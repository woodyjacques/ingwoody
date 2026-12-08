import api from './api';

export type PackageAudience = 'company' | 'junior';
export interface Package { id: number; name: string; credits: number; priceUsd: number; isActive: boolean; sortOrder: number; audience: PackageAudience }
export interface PackagesResponse { audience: PackageAudience; packages: Package[]; welcomeCredits: number; paypal: { enabled: boolean; mode: string; clientId: string | null } }
export interface Order { id: number; packageName: string; credits: number; amountUsd: number; method: 'paypal' | 'manual'; status: 'pending' | 'paid' | 'cancelled'; reference: string | null; paypalOrderId: string | null; paidAt: string | null; createdAt: string; note: string | null }
export interface Transaction { id: number; delta: number; balanceAfter: number; reason: string; refId: number | null; note: string | null; createdAt: string }

const creditsService = {
  async packages(audience: PackageAudience = 'company'): Promise<PackagesResponse> { return (await api.get('/credits/packages', { params: { audience } })).data; },
  async createOrder(packageId: number): Promise<{ order: Order; approveUrl?: string | null }> { return (await api.post('/credits/orders', { packageId })).data; },
  async capture(orderId: number): Promise<{ order: Order; alreadyPaid: boolean }> { return (await api.post(`/credits/orders/${orderId}/capture`)).data; },
  async cancel(orderId: number): Promise<Order> { return (await api.post(`/credits/orders/${orderId}/cancel`)).data; },
  async orders(): Promise<Order[]> { return (await api.get('/credits/orders')).data; },
  async transactions(): Promise<Transaction[]> { return (await api.get('/credits/transactions')).data; },
};
export default creditsService;
