import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CreditPackage } from './entities/credit-package.entity';
import { CreditOrder, OrderStatus, PaymentMethod } from './entities/credit-order.entity';
import { CreditReason, CreditTransaction } from './entities/credit-transaction.entity';
import { Company } from '../companies/entities/company.entity';
import { CompaniesService } from '../companies/companies.service';
import { PaypalService } from './paypal.service';
import { EmailService } from '../email/email.service';
import { URL_FRONTEND } from '../url';

export const DEFAULT_PACKAGES: Array<Partial<CreditPackage>> = [
  { name: '1 contacto', credits: 1, priceUsd: '15.00', sortOrder: 1 },
  { name: '5 contactos', credits: 5, priceUsd: '50.00', sortOrder: 2 },
  { name: '15 contactos', credits: 15, priceUsd: '120.00', sortOrder: 3 },
];

@Injectable()
export class CreditsService {
  private readonly logger = new Logger(CreditsService.name);

  constructor(
    @InjectRepository(CreditPackage) private readonly packages: Repository<CreditPackage>,
    @InjectRepository(CreditOrder) private readonly orders: Repository<CreditOrder>,
    @InjectRepository(CreditTransaction) private readonly tx: Repository<CreditTransaction>,
    @InjectRepository(Company) private readonly companiesRepo: Repository<Company>,
    private readonly companies: CompaniesService,
    private readonly paypal: PaypalService,
    private readonly email: EmailService,
    private readonly dataSource: DataSource,
  ) {}

  // ───────────── Paquetes ─────────────

  async listPackages() {
    const list = await this.packages.find({ where: { isActive: true }, order: { sortOrder: 'ASC' } });
    return {
      packages: list.map((p) => ({ ...p, priceUsd: Number(p.priceUsd) })),
      paypal: { enabled: this.paypal.isConfigured(), mode: this.paypal.mode, clientId: this.paypal.clientId() },
      manual: { enabled: true, instructions: process.env.MANUAL_PAYMENT_INSTRUCTIONS || 'Escríbenos para coordinar el pago.' },
    };
  }

  // ───────────── Movimientos de créditos (libro mayor) ─────────────

  /** Suma o resta créditos de forma atómica y deja el movimiento registrado. Devuelve el saldo nuevo. */
  async adjust(companyId: number, delta: number, reason: CreditReason, refId: number | null, note: string | null = null): Promise<number> {
    return this.dataSource.transaction(async (m) => {
      const company = await m.getRepository(Company).findOne({ where: { id: companyId }, lock: { mode: 'pessimistic_write' } });
      if (!company) throw new NotFoundException('Empresa no encontrada');
      const after = company.credits + delta;
      if (after < 0) throw new ForbiddenException('No tienes créditos suficientes. Compra un paquete para contactar.');
      await m.getRepository(Company).update({ id: companyId }, { credits: after });
      await m.getRepository(CreditTransaction).save({ companyId, delta, balanceAfter: after, reason, refId, note });
      return after;
    });
  }

  // ───────────── Órdenes ─────────────

  private reference(id: number): string {
    return `TAL-${String(id).padStart(6, '0')}`;
  }

  async createOrder(userId: number, packageId: number, method: 'paypal' | 'manual') {
    const company = await this.companies.byUserId(userId);
    const pack = await this.packages.findOne({ where: { id: packageId, isActive: true } });
    if (!pack) throw new NotFoundException('Paquete no disponible');
    if (method === 'paypal' && !this.paypal.isConfigured()) throw new BadRequestException('El pago con PayPal no está disponible todavía. Elige transferencia.');

    const order = await this.orders.save(
      this.orders.create({
        companyId: company.id,
        packageId: pack.id,
        packageName: pack.name,
        credits: pack.credits,
        amountUsd: pack.priceUsd,
        method: method === 'paypal' ? PaymentMethod.PAYPAL : PaymentMethod.MANUAL,
        status: OrderStatus.PENDING,
      }),
    );
    order.reference = this.reference(order.id);

    if (method === 'paypal') {
      const pp = await this.paypal.createOrder(
        Number(pack.priceUsd).toFixed(2),
        order.reference,
        `Talento · ${pack.name} (${pack.credits} crédito${pack.credits === 1 ? '' : 's'} de contacto)`,
        `${URL_FRONTEND}/empresa/creditos?orden=${order.id}&estado=aprobado`,
        `${URL_FRONTEND}/empresa/creditos?orden=${order.id}&estado=cancelado`,
      );
      order.paypalOrderId = pp.id;
      await this.orders.save(order);
      return { order: this.view(order), approveUrl: pp.approveUrl, paypalOrderId: pp.id };
    }

    await this.orders.save(order);
    const user = (await this.companies.byId(company.id)).user;
    const instructions = process.env.MANUAL_PAYMENT_INSTRUCTIONS || 'Escríbenos para coordinar el pago.';
    this.email.sendOrderManual(user.email, company.contactName, order.reference, order.credits, Number(order.amountUsd).toFixed(2), instructions).catch(() => undefined);
    this.email.notifyAdmin(`Nuevo pedido ${order.reference} (transferencia)`, [`${company.name} pidió ${order.credits} crédito(s) por US$${order.amountUsd}. Márcalo como pagado cuando llegue el dinero.`], [{ label: 'Abrir panel', url: `${URL_FRONTEND}/admin/pedidos` }]).catch(() => undefined);
    return { order: this.view(order), instructions };
  }

  /** La empresa vuelve de PayPal: capturamos el pago y activamos los créditos. */
  async capture(userId: number, orderId: number) {
    const company = await this.companies.byUserId(userId);
    const order = await this.orders.findOne({ where: { id: orderId, companyId: company.id } });
    if (!order) throw new NotFoundException('Pedido no encontrado');
    if (order.status === OrderStatus.PAID) return { order: this.view(order), alreadyPaid: true };
    if (order.method !== PaymentMethod.PAYPAL || !order.paypalOrderId) throw new BadRequestException('Este pedido no es de PayPal');
    const cap = await this.paypal.captureOrder(order.paypalOrderId);
    if (cap.status !== 'COMPLETED' && cap.captureStatus !== 'COMPLETED') {
      throw new BadRequestException(`El pago no se completó (estado ${cap.captureStatus || cap.status}).`);
    }
    await this.markPaid(order.id, null, cap.captureId || null, 'PayPal');
    return { order: this.view(await this.orders.findOneByOrFail({ id: order.id })), alreadyPaid: false };
  }

  /** Activa los créditos de una orden pendiente (admin o PayPal). Idempotente. */
  async markPaid(orderId: number, adminUserId: number | null, captureId: string | null = null, note: string | null = null) {
    const order = await this.orders.findOne({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Pedido no encontrado');
    if (order.status === OrderStatus.PAID) return order;
    if (order.status === OrderStatus.CANCELLED) throw new BadRequestException('El pedido está cancelado');
    order.status = OrderStatus.PAID;
    order.paidAt = new Date();
    order.approvedByUserId = adminUserId;
    order.paypalCaptureId = captureId;
    order.note = note;
    await this.orders.save(order);
    const balance = await this.adjust(order.companyId, order.credits, CreditReason.PURCHASE, order.id, `Pedido ${order.reference}`);
    const company = await this.companies.byId(order.companyId);
    this.email.sendOrderPaid(company.user.email, company.contactName, order.credits, balance).catch(() => undefined);
    return order;
  }

  async cancel(orderId: number, note: string | null) {
    const order = await this.orders.findOneBy({ id: orderId });
    if (!order) throw new NotFoundException('Pedido no encontrado');
    if (order.status === OrderStatus.PAID) throw new BadRequestException('No se puede cancelar un pedido pagado');
    order.status = OrderStatus.CANCELLED;
    order.note = note;
    await this.orders.save(order);
    return order;
  }

  async cancelOwn(userId: number, orderId: number) {
    const company = await this.companies.byUserId(userId);
    const order = await this.orders.findOne({ where: { id: orderId, companyId: company.id } });
    if (!order) throw new NotFoundException('Pedido no encontrado');
    return this.view(await this.cancel(order.id, 'Cancelado por la empresa'));
  }

  async myOrders(userId: number) {
    const company = await this.companies.byUserId(userId);
    const list = await this.orders.find({ where: { companyId: company.id }, order: { createdAt: 'DESC' }, take: 50 });
    return list.map((o) => this.view(o));
  }

  async myTransactions(userId: number) {
    const company = await this.companies.byUserId(userId);
    return this.tx.find({ where: { companyId: company.id }, order: { createdAt: 'DESC' }, take: 100 });
  }

  view(o: CreditOrder) {
    return { ...o, amountUsd: Number(o.amountUsd) };
  }

  // ───────────── Webhook PayPal ─────────────

  async handleWebhook(headers: Record<string, any>, rawBody: string) {
    const ok = await this.paypal.verifyWebhook(headers, rawBody).catch(() => false);
    if (!ok) {
      this.logger.warn('Webhook de PayPal con firma inválida: ignorado');
      return { ok: false };
    }
    const event = JSON.parse(rawBody);
    const type = String(event.event_type || '');
    this.logger.log(`Webhook PayPal: ${type}`);
    if (type === 'PAYMENT.CAPTURE.COMPLETED' || type === 'CHECKOUT.ORDER.APPROVED' || type === 'CHECKOUT.ORDER.COMPLETED') {
      const ppOrderId: string | undefined =
        event.resource?.supplementary_data?.related_ids?.order_id || (type.startsWith('CHECKOUT') ? event.resource?.id : undefined);
      const reference: string | undefined = event.resource?.custom_id || event.resource?.purchase_units?.[0]?.custom_id;
      let order: CreditOrder | null = null;
      if (ppOrderId) order = await this.orders.findOne({ where: { paypalOrderId: ppOrderId } });
      if (!order && reference) order = await this.orders.findOne({ where: { reference } });
      if (order && order.status === OrderStatus.PENDING) {
        if (type === 'CHECKOUT.ORDER.APPROVED') {
          // Aprobada pero no capturada (la empresa cerró la pestaña): capturamos nosotros.
          const cap = await this.paypal.captureOrder(order.paypalOrderId!).catch(() => null);
          if (cap && (cap.status === 'COMPLETED' || cap.captureStatus === 'COMPLETED')) await this.markPaid(order.id, null, cap.captureId || null, 'PayPal (webhook)');
        } else {
          await this.markPaid(order.id, null, event.resource?.id || null, 'PayPal (webhook)');
        }
      }
    }
    return { ok: true };
  }

  // ───────────── Admin ─────────────

  async allPackages() {
    return (await this.packages.find({ order: { sortOrder: 'ASC' } })).map((p) => ({ ...p, priceUsd: Number(p.priceUsd) }));
  }

  async savePackages(list: Array<{ id?: number; name: string; credits: number; priceUsd: number; isActive: boolean; sortOrder: number }>) {
    for (const p of list) {
      await this.packages.save({ id: p.id, name: p.name.trim(), credits: p.credits, priceUsd: p.priceUsd.toFixed(2), isActive: p.isActive, sortOrder: p.sortOrder });
    }
    return this.allPackages();
  }

  async allOrders(status?: string) {
    const where = status ? { status: status as OrderStatus } : {};
    const list = await this.orders.find({ where, relations: { company: { user: true } }, order: { createdAt: 'DESC' }, take: 200 });
    return list.map((o) => ({ ...this.view(o), company: { id: o.company.id, name: o.company.name, contactName: o.company.contactName, email: o.company.user?.email, credits: o.company.credits } }));
  }

  async adminAdjust(companyId: number, delta: number, note: string, adminId: number) {
    const balance = await this.adjust(companyId, delta, CreditReason.ADMIN, adminId, note);
    return { balance };
  }
}
