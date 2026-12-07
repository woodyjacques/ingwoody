import api from './api';

export interface Package { id: number; name: string; credits: number; priceUsd: number; isActive: boolean; sortOrder: number }
export interface PackagesResponse { packages: Package[]; paypal: { enabled: boolean; mode: string; clientId: string | null }; manual: { enabled: boolean; instructions: string } }
export interface Order { id: number; packageName: string; credits: number; amountUsd: number; method: 'paypal' | 'manual'; status: 'pending' | 'paid' | 'cancelled'; reference: string | null; paypalOrderId: string | null; paidAt: string | null; createdAt: string; note: string | null }
export interface Transaction { id: number; delta: number; balanceAfter: number; reason: string; refId: number | null; note: string | null; createdAt: string }

const creditsService = {
  async packages(): Promise<PackagesResponse> { return (await api.get('/credits/packages')).data; },
  async createOrder(packageId: number, method: 'paypal' | 'manual'): Promise<{ order: Order; approveUrl?: string | null; instructions?: string }> { return (await api.post('/credits/orders', { packageId, method })).data; },
  async capture(orderId: number): Promise<{ order: Order; alreadyPaid: boolean }> { return (await api.post(`/credits/orders/${orderId}/capture`)).data; },
  async cancel(orderId: number): Promise<Order> { return (await api.post(`/credits/orders/${orderId}/cancel`)).data; },
  async orders(): Promise<Order[]> { return (await api.get('/credits/orders')).data; },
  async transactions(): Promise<Transaction[]> { return (await api.get('/credits/transactions')).data; },
};
export default creditsService;
