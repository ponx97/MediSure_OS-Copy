
import { api } from './api';
import { Member, AuditLog } from '../types';

export const memberService = {
  async getAll(): Promise<Member[]> {
    try {
        const data = await api.get('/members');
        return data || [];
    } catch (e) {
        return [];
    }
  },

  async save(member: Member): Promise<Member | null> {
    // Generate a unique ID if not present
    const id = (member.id && member.id.trim() !== '' && !member.id.startsWith('temp-')) 
        ? member.id 
        : `MEM-${Date.now()}`;
        
    const payload = { ...member, id };
    return await api.post('/members', payload);
  },

  async bulkUpdateStatus(ids: string[], status: 'Active' | 'Suspended' | 'Terminated'): Promise<void> {
    await api.post('/members/bulk-status', { ids, status });
  },

  async uploadFile(file: File, path: string): Promise<string | null> {
    // Mock upload for now - in production this would hit Supabase Storage or similar
    return URL.createObjectURL(file);
  },

  async saveAuditLog(log: AuditLog): Promise<void> {
    await api.post('/audit-logs', log);
  },

  async getAuditLogs(recordId: string): Promise<AuditLog[]> {
    try {
        const data = await api.get(`/audit-logs/${recordId}`);
        return data || [];
    } catch (e) {
        return [];
    }
  }
};
