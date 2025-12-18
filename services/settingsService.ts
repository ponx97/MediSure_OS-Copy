
import { api } from './api';
import { MedicalCode, ProviderDiscipline } from '../types';

export const settingsService = {
  async getMedicalCodes(): Promise<MedicalCode[]> {
    const data = await api.get('/medical-codes');
    return data || [];
  },

  async saveMedicalCode(code: MedicalCode): Promise<void> {
    await api.post('/medical-codes', code);
  },

  async getDisciplines(): Promise<ProviderDiscipline[]> {
    const data = await api.get('/provider-disciplines');
    return data || [];
  },

  async saveDiscipline(disc: ProviderDiscipline): Promise<void> {
    await api.post('/provider-disciplines', disc);
  }
};
