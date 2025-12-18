
import { api } from './api';
import { Agent, Commission, CommissionRule } from '../types';

export const agentService = {
    async getAll(): Promise<Agent[]> {
        const data = await api.get('/agents');
        return data || [];
    },

    async save(agent: Agent): Promise<Agent | null> {
        return await api.post('/agents', agent);
    },

    async getCommissions(): Promise<Commission[]> {
        const data = await api.get('/commissions');
        return data || [];
    },

    async updateCommissionStatus(ids: string[], status: string): Promise<void> {
        await api.post('/commissions/bulk-status', { ids, status });
    },

    async getRules(): Promise<CommissionRule[]> {
        const data = await api.get('/commission-rules');
        return data || [];
    },

    async calculatePendingCommissions(): Promise<Commission[]> {
        const data = await api.post('/commissions/calculate', {});
        return data || [];
    },
    
    async seedDefaultRules(): Promise<void> {
        await api.post('/commission-rules/seed', {});
    }
};
