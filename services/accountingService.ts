
import { api } from './api';
import { Account, JournalEntry } from '../types';

export const accountingService = {
    async getChartOfAccounts(): Promise<Account[]> {
        const data = await api.get('/accounts');
        return data || [];
    },

    async createAccount(account: Partial<Account>): Promise<Account | null> {
        return await api.post('/accounts', account);
    },

    async getJournalEntries(limit = 100): Promise<JournalEntry[]> {
        const data = await api.get(`/journal-entries?limit=${limit}`);
        return data || [];
    },

    async postJournal(entry: any, lines: any[]): Promise<boolean> {
        const result = await api.post('/journal-entries', { ...entry, lines });
        return !!result;
    },

    async seedDefaults() {
        await api.post('/accounts/seed', {});
    }
};
