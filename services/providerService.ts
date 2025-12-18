
import { api } from './api';
import { Provider, Remittance, AuditLog } from '../types';

export const providerService = {
  async getAll(): Promise<Provider[]> {
    const data = await api.get('/providers');
    return data || [];
  },

  async save(provider: Provider, performedBy: string = 'System'): Promise<Provider | null> {
    const id = (provider.id && provider.id !== '') ? provider.id : `PRV-${Date.now()}`;
    const payload = { ...provider, id };
    return await api.post('/providers', payload);
  },

  async getRemittances(providerId?: string): Promise<Remittance[]> {
    const data = await api.get('/remittances');
    const all = data || [];
    return providerId ? all.filter((r: any) => r.providerId === providerId) : all;
  },

  async createRemittance(remittance: Remittance): Promise<void> {
    await api.post('/remittances', remittance);
  },

  async getAuditLogs(providerId: string): Promise<AuditLog[]> {
    const data = await api.get(`/audit-logs/${providerId}`);
    return data || [];
  }
};
