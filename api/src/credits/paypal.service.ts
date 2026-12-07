import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';

/**
 * PayPal Checkout (Orders API v2) con la cuenta de negocio. Sin SDK: 4 llamadas REST.
 * PAYPAL_MODE=sandbox usa api-m.sandbox.paypal.com; live usa api-m.paypal.com.
 */
@Injectable()
export class PaypalService {
  private readonly logger = new Logger(PaypalService.name);
  private token: { value: string; exp: number } | null = null;
  readonly mode = process.env.PAYPAL_MODE === 'live' ? 'live' : 'sandbox';
  private readonly base = this.mode === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';

  isConfigured(): boolean {
    return Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
  }

  clientId(): string | null {
    return process.env.PAYPAL_CLIENT_ID || null;
  }

  private async accessToken(): Promise<string> {
    if (!this.isConfigured()) throw new ServiceUnavailableException('PayPal no está configurado');
    if (this.token && this.token.exp > Date.now()) return this.token.value;
    const auth = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString('base64');
    const res = await fetch(`${this.base}/v1/oauth2/token`, {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=client_credentials',
    });
    if (!res.ok) {
      this.logger.error(`PayPal token ${res.status}: ${await res.text()}`);
      throw new ServiceUnavailableException('No se pudo conectar con PayPal');
    }
    const data = (await res.json()) as { access_token: string; expires_in: number };
    this.token = { value: data.access_token, exp: Date.now() + (data.expires_in - 60) * 1000 };
    return data.access_token;
  }

  private async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const token = await this.accessToken();
    const res = await fetch(`${this.base}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    if (!res.ok) {
      this.logger.error(`PayPal ${method} ${path} → ${res.status}: ${text}`);
      throw new ServiceUnavailableException('PayPal devolvió un error. Intenta de nuevo.');
    }
    return (text ? JSON.parse(text) : {}) as T;
  }

  /** Crea la orden y devuelve el id y el enlace de aprobación. */
  async createOrder(amountUsd: string, reference: string, description: string, returnUrl: string, cancelUrl: string) {
    const order = await this.call<{ id: string; links: Array<{ rel: string; href: string }> }>('POST', '/v2/checkout/orders', {
      intent: 'CAPTURE',
      purchase_units: [{ reference_id: reference, custom_id: reference, description, amount: { currency_code: 'USD', value: amountUsd } }],
      payment_source: {
        paypal: {
          experience_context: {
            brand_name: 'Talento · Ing. Woody',
            locale: 'es-ES',
            user_action: 'PAY_NOW',
            shipping_preference: 'NO_SHIPPING',
            return_url: returnUrl,
            cancel_url: cancelUrl,
          },
        },
      },
    });
    const approve = order.links.find((l) => l.rel === 'payer-action' || l.rel === 'approve')?.href || null;
    return { id: order.id, approveUrl: approve };
  }

  /** Captura el pago. Devuelve el estado y el id de la captura. */
  async captureOrder(orderId: string) {
    const res = await this.call<any>('POST', `/v2/checkout/orders/${orderId}/capture`, {});
    const capture = res?.purchase_units?.[0]?.payments?.captures?.[0];
    return { status: String(res?.status || ''), captureId: capture?.id as string | undefined, captureStatus: capture?.status as string | undefined, amount: capture?.amount?.value as string | undefined };
  }

  async getOrder(orderId: string) {
    return this.call<any>('GET', `/v2/checkout/orders/${orderId}`);
  }

  /** Verifica la firma de un webhook con la API de PayPal. */
  async verifyWebhook(headers: Record<string, string | string[] | undefined>, rawBody: string): Promise<boolean> {
    const webhookId = process.env.PAYPAL_WEBHOOK_ID;
    if (!webhookId) {
      this.logger.warn('PAYPAL_WEBHOOK_ID vacío: webhook ignorado');
      return false;
    }
    const h = (k: string) => String(headers[k] ?? headers[k.toLowerCase()] ?? '');
    const res = await this.call<{ verification_status: string }>('POST', '/v1/notifications/verify-webhook-signature', {
      auth_algo: h('paypal-auth-algo'),
      cert_url: h('paypal-cert-url'),
      transmission_id: h('paypal-transmission-id'),
      transmission_sig: h('paypal-transmission-sig'),
      transmission_time: h('paypal-transmission-time'),
      webhook_id: webhookId,
      webhook_event: JSON.parse(rawBody),
    });
    return res.verification_status === 'SUCCESS';
  }
}
