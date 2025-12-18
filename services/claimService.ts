
import { api } from './api';
import { Claim } from '../types';

export const claimService = {
  async getAll(): Promise<Claim[]> {
    const data = await api.get('/claims');
    return data || [];
  },

  async getByProvider(providerId: string): Promise<Claim[]> {
    const all = await this.getAll();
    return all.filter(c => c.providerId === providerId);
  },

  async updateStatus(claimId: string, status: 'Paid' | 'Approved' | 'Rejected', updates?: Partial<Claim>): Promise<void> {
    await api.put(`/claims/${claimId}`, { status, ...updates });
  },

  async create(claim: Claim): Promise<Claim | null> {
      return await api.post('/claims', claim);
  }
};
