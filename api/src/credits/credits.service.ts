import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CreditPackage, PackageAudience } from './entities/credit-package.entity';
import { CreditOrder, OrderStatus, PaymentMethod } from './entities/credit-order.entity';
import { CreditReason, CreditTransaction } from './entities/credit-transaction.entity';
import { Company } from '../companies/entities/company.entity';
import { JuniorProfile } from '../juniors/entities/junior-profile.entity';
import { User, UserRole } from '../users/entities/user.entity';
import { CompaniesService } from '../companies/companies.service';
import { JuniorsService } from '../juniors/juniors.service';
import { CreditOwner, LedgerService } from './ledger.service';
import { PaypalService } from './paypal.service';
import { EmailService } from '../email/email.service';
import { URL_FRONTEND } from '../url';
import { ExamsService } from '../exams/exams.service';

export const DEFAULT_PACKAGES: Array<Partial<CreditPackage>> = [
  { name: '1 contacto', credits: 1, priceUsd: '15.00', sortOrder: 1, audience: 'company' },
  { name: '5 contactos', credits: 5, priceUsd: '50.00', sortOrder: 2, audience: 'company' },
  { name: '15 contactos', credits: 15, priceUsd: '120.00', sortOrder: 3, audience: 'company' },
  { name: '1 postulación', credits: 1, priceUsd: '3.00', sortOrder: 1, audience: 'junior' },
  { name: '5 postulaciones', credits: 5, priceUsd: '10.00', sortOrder: 2, audience: 'junior' },
  { name: '15 postulaciones', credits: 15, priceUsd: '25.00', sortOrder: 3, audience: 'junior' },
];

@Injectable()
export class CreditsService {
  private readonly logger = new Logger(CreditsService.name);

  constructor(
    @InjectRepository(CreditPackage) private readonly packages: Repository<CreditPackage>,
    @InjectRepository(CreditOrder) private readonly orders: Repository<CreditOrder>,
    @InjectRepository(CreditTransaction) private readonly tx: Repository<CreditTransaction>,
    @InjectRepository(Company) private readonly companiesRepo: Repository<Company>,
    @InjectRepository(JuniorProfile) private readonly juniorsRepo: Repository<JuniorProfile>,
    private readonly companies: CompaniesService,
    private readonly juniors: JuniorsService,
    private readonly ledger: LedgerService,
    private readonly paypal: PaypalService,
    private readonly email: EmailService,
    private readonly examsService: ExamsService,
  ) {}

  // ───────────── Dueño del saldo (empresa o junior) ─────────────

  /** Quién compra/gasta: la empresa o el junior detrás del usuario con sesión. */
  private async ownerOf(user: Pick<User, 'id' | 'role'>): Promise<{ owner: CreditOwner; audience: PackageAudience; base: string }> {
    if (user.role === UserRole.COMPANY) {
      const c = await this.companies.byUserId(user.id);
      this.companies.assertApproved(c);
      return { owner: { companyId: c.id }, audience: 'company', base: '/empresa/creditos' };
    }
    const p = await this.juniors.byUserId(user.id);
    return { owner: { juniorId: p.id }, audience: 'junior', base: '/junior/creditos' };
  }

  private whereOwner(owner: CreditOwner) {
    return owner.companyId !== undefined ? { companyId: owner.companyId } : { juniorId: owner.juniorId };
  }

  /** Correo y nombre del dueño de una compra (para avisarle). */
  private async recipientOf(order: CreditOrder): Promise<{ email: string; name: string; base: string } | null> {
    if (order.companyId) {
      const c = await this.companies.byId(order.companyId);
      return c.user ? { email: c.user.email, name: c.contactName, base: '/empresa/buscar' } : null;
    }
    if (order.juniorId) {
      const p = await this.juniorsRepo.findOne({ where: { id: order.juniorId }, relations: { user: true } });
      return p?.user ? { email: p.user.email, name: p.fullName, base: '/vacantes' } : null;
    }
    return null;
  }

  // ───────────── Paquetes ─────────────

  async listPackages(audience: PackageAudience = 'company') {
    const list = await this.packages.find({ where: { isActive: true, audience }, order: { sortOrder: 'ASC' } });
    return {
      audience,
      packages: list.map((p) => ({ ...p, priceUsd: Number(p.priceUsd) })),
      welcomeCredits: await this.ledger.welcomeAmount(audience),
      paypal: { enabled: this.paypal.isConfigured(), mode: this.paypal.mode, clientId: this.paypal.clientId() },
    };
  }

  // ───────────── Movimientos de créditos (libro mayor) ─────────────

  /** Suma o resta créditos de forma atómica y deja el movimiento registrado. Devuelve el saldo nuevo. */
  adjust(owner: CreditOwner, delta: number, reason: CreditReason, refId: number | null, note: string | null = null): Promise<number> {
    return this.ledger.adjust(owner, delta, reason, refId, note);
  }

  // ───────────── Órdenes ─────────────

  private reference(id: number): string {
    return `TAL-${String(id).padStart(6, '0')}`;
  }

  /** Crea la compra en PayPal y devuelve el enlace de aprobación. Compra una empresa o un junior. */
  async createOrder(user: Pick<User, 'id' | 'role'>, packageId: number) {
    const { owner, audience, base } = await this.ownerOf(user);
    const pack = await this.packages.findOne({ where: { id: packageId, isActive: true, audience } });
    if (!pack) throw new NotFoundException('Paquete no disponible');
    if (!this.paypal.isConfigured()) throw new BadRequestException('El pago con PayPal no está disponible todavía.');

    const order = await this.orders.save(
      this.orders.create({
        ...this.whereOwner(owner),
        packageId: pack.id,
        packageName: pack.name,
        credits: pack.credits,
        amountUsd: pack.priceUsd,
        method: PaymentMethod.PAYPAL,
        status: OrderStatus.PENDING,
      }),
    );
    order.reference = this.reference(order.id);

    const pp = await this.paypal.createOrder(
      Number(pack.priceUsd).toFixed(2),
      order.reference,
      `Talento · ${pack.name} (${pack.credits} crédito${pack.credits === 1 ? '' : 's'})`,
      `${URL_FRONTEND}${base}?orden=${order.id}&estado=aprobado`,
      `${URL_FRONTEND}${base}?orden=${order.id}&estado=cancelado`,
    );
    order.paypalOrderId = pp.id;
    await this.orders.save(order);
    return { order: this.view(order), approveUrl: pp.approveUrl, paypalOrderId: pp.id };
  }

  /** La empresa vuelve de PayPal: capturamos el pago y activamos los créditos. */
  async capture(user: Pick<User, 'id' | 'role'>, orderId: number) {
    const { owner } = await this.ownerOf(user);
    const order = await this.orders.findOne({ where: { id: orderId, ...this.whereOwner(owner) } });
    if (!order) throw new NotFoundException('Compra no encontrada');
    if (order.status === OrderStatus.PAID) return { order: this.view(order), alreadyPaid: true };
    if (order.method !== PaymentMethod.PAYPAL || !order.paypalOrderId) throw new BadRequestException('Esta compra no es de PayPal');
    const cap = await this.paypal.captureOrder(order.paypalOrderId);
    if (cap.status !== 'COMPLETED' && cap.captureStatus !== 'COMPLETED') {
      throw new BadRequestException(`El pago no se completó (estado ${cap.captureStatus || cap.status}).`);
    }
    await this.markPaid(order.id, null, cap.captureId || null, 'PayPal', cap.amount);
    return { order: this.view(await this.orders.findOneByOrFail({ id: order.id })), alreadyPaid: false };
  }

  /**
   * Activa los créditos de una compra cobrada en PayPal. Idempotente y atómico: la fila pasa a "paid" con un
   * UPDATE condicional, así que si el webhook y el regreso del navegador llegan a la vez solo uno acredita.
   * Si el monto capturado no coincide con el de la compra, no se acredita y queda registrado para revisar.
   */
  async markPaid(orderId: number, adminUserId: number | null, captureId: string | null = null, note: string | null = null, paidAmount?: string) {
    const order = await this.orders.findOne({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Compra no encontrada');
    if (order.status === OrderStatus.PAID) return order;
    if (paidAmount !== undefined && Math.abs(Number(paidAmount) - Number(order.amountUsd)) > 0.005) {
      this.logger.error(`Compra ${order.reference}: PayPal capturó US$${paidAmount} pero la compra es de US$${order.amountUsd}. No se acredita.`);
      await this.orders.update({ id: order.id }, { note: `Monto no coincide: PayPal US$${paidAmount} vs US$${order.amountUsd} (captura ${captureId || '?'})` });
      throw new BadRequestException('El monto pagado no coincide con la compra. Escríbenos y lo revisamos.');
    }
    // Una compra cancelada en Talento pero cobrada igual en PayPal también se acredita: el dinero entró.
    const res = await this.orders.update(
      { id: order.id, status: In([OrderStatus.PENDING, OrderStatus.CANCELLED]) },
      { status: OrderStatus.PAID, paidAt: new Date(), approvedByUserId: adminUserId, paypalCaptureId: captureId, note },
    );
    if (!res.affected) return (await this.orders.findOneBy({ id: order.id })) || order;
    const owner: CreditOwner = order.companyId ? { companyId: order.companyId } : { juniorId: order.juniorId! };
    const balance = await this.adjust(owner, order.credits, CreditReason.PURCHASE, order.id, `Compra ${order.reference}`);
    const to = await this.recipientOf(order);
    if (to) this.email.sendOrderPaid(to.email, to.name, order.credits, balance, to.base).catch(() => undefined);
    return order;
  }

  async cancel(orderId: number, note: string | null) {
    const order = await this.orders.findOneBy({ id: orderId });
    if (!order) throw new NotFoundException('Compra no encontrada');
    if (order.status === OrderStatus.PAID) throw new BadRequestException('No se puede cancelar una compra pagada');
    order.status = OrderStatus.CANCELLED;
    order.note = note;
    await this.orders.save(order);
    return order;
  }

  async cancelOwn(user: Pick<User, 'id' | 'role'>, orderId: number) {
    const { owner } = await this.ownerOf(user);
    const order = await this.orders.findOne({ where: { id: orderId, ...this.whereOwner(owner) } });
    if (!order) throw new NotFoundException('Compra no encontrada');
    return this.view(await this.cancel(order.id, 'Cancelado por el comprador'));
  }

  async myOrders(user: Pick<User, 'id' | 'role'>) {
    const { owner } = await this.ownerOf(user);
    const list = await this.orders.find({ where: this.whereOwner(owner), order: { createdAt: 'DESC' }, take: 50 });
    return list.map((o) => this.view(o));
  }

  async myTransactions(user: Pick<User, 'id' | 'role'>) {
    const { owner } = await this.ownerOf(user);
    return this.tx.find({ where: this.whereOwner(owner), order: { createdAt: 'DESC' }, take: 100 });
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
      if (!order) {
        // Puede ser un pago para repetir el examen (referencias REP-…).
        await this.examsService.handlePaypalEvent(type, ppOrderId, reference, event.resource?.id, event.resource?.amount?.value);
        return { ok: true };
      }
      if (order.status === OrderStatus.PENDING) {
        if (type === 'CHECKOUT.ORDER.APPROVED') {
          // Aprobada pero no capturada (la empresa cerró la pestaña): capturamos nosotros.
          const cap = await this.paypal.captureOrder(order.paypalOrderId!).catch(() => null);
          if (cap && (cap.status === 'COMPLETED' || cap.captureStatus === 'COMPLETED')) await this.markPaid(order.id, null, cap.captureId || null, 'PayPal (webhook)', cap.amount);
        } else if (type === 'PAYMENT.CAPTURE.COMPLETED') {
          await this.markPaid(order.id, null, event.resource?.id || null, 'PayPal (webhook)', event.resource?.amount?.value);
        }
      }
    }
    return { ok: true };
  }

  // ───────────── Admin ─────────────

  async allPackages() {
    return (await this.packages.find({ order: { audience: 'ASC', sortOrder: 'ASC' } })).map((p) => ({ ...p, priceUsd: Number(p.priceUsd) }));
  }

  async savePackages(list: Array<{ id?: number; name: string; credits: number; priceUsd: number; isActive: boolean; sortOrder: number; audience?: PackageAudience }>) {
    for (const p of list) {
      await this.packages.save({ id: p.id, name: p.name.trim(), credits: p.credits, priceUsd: p.priceUsd.toFixed(2), isActive: p.isActive, sortOrder: p.sortOrder, audience: p.audience || 'company' });
    }
    return this.allPackages();
  }

  async allOrders(status?: string) {
    const where = status ? { status: status as OrderStatus } : {};
    const list = await this.orders.find({ where, relations: { company: { user: true }, junior: { user: true } }, order: { createdAt: 'DESC' }, take: 200 });
    return list.map((o) => ({
      ...this.view(o),
      company: o.company ? { id: o.company.id, name: o.company.name, contactName: o.company.contactName, email: o.company.user?.email, credits: o.company.credits } : null,
      junior: o.junior ? { id: o.junior.id, name: o.junior.fullName, slug: o.junior.slug, email: o.junior.user?.email, credits: o.junior.credits } : null,
    }));
  }

  async adminAdjust(owner: CreditOwner, delta: number, note: string, adminId: number) {
    const balance = await this.adjust(owner, delta, CreditReason.ADMIN, adminId, note);
    return { balance };
  }
}
