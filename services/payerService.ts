
import { api } from './api';
import { PremiumPayer, Invoice, Payment, PayerDocument, Member } from '../types';
import { memberService } from './memberService';

export const payerService = {
  async getAll(): Promise<PremiumPayer[]> {
    const data = await api.get('/payers');
    return data || [];
  },

  async save(payer: PremiumPayer): Promise<PremiumPayer | null> {
    const id = payer.id || `PAY-${Date.now()}`;
    const payload = { ...payer, id };
    return await api.post('/payers', payload);
  },

  async getMembers(payerId: string): Promise<Member[]> {
    const allMembers = await memberService.getAll();
    return allMembers.filter(m => m.premiumPayerId === payerId);
  },

  async getInvoices(payerId: string): Promise<Invoice[]> {
    const all = await this.getAllInvoices();
    return all.filter(i => i.payerId === payerId);
  },

  async getAllInvoices(): Promise<Invoice[]> {
    const data = await api.get('/invoices');
    return data || [];
  },

  async createInvoice(invoice: Invoice): Promise<Invoice | null> {
    return await api.post('/invoices', invoice);
  },

  async recordPayment(payment: Payment): Promise<Payment | null> {
    return await api.post('/payments', payment);
  },

  async getPayments(payerId: string): Promise<Payment[]> {
    const data = await api.get('/payments');
    const all = data || [];
    return all.filter((p: any) => p.payerId === payerId);
  },

  async getDocuments(payerId: string): Promise<PayerDocument[]> {
    const data = await api.get(`/payer-documents/${payerId}`);
    return data || [];
  },

  async autoAllocatePayment(payerId: string, paymentId: string, amount: number): Promise<void> {
    await api.post('/payments/allocate', { payerId, paymentId, amount });
  }
};
