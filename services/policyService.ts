
import { api } from './api';
import { Policy, Benefit } from '../types';

export const policyService = {
  async getPolicies(): Promise<Policy[]> {
    const data = await api.get('/policies');
    return data || [];
  },

  async savePolicy(policy: Policy): Promise<void> {
    await api.post('/policies', policy);
  },

  async getBenefits(): Promise<Benefit[]> {
    const data = await api.get('/benefits');
    return data || [];
  },

  async saveBenefit(benefit: Benefit): Promise<void> {
      await api.post('/benefits', benefit);
  },
  
  async deleteBenefit(id: string): Promise<void> {
      await api.delete(`/benefits/${id}`);
  }
};
