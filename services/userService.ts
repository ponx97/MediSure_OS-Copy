
import { api } from './api';
import { User } from '../types';

export const userService = {
  async getAll(): Promise<User[]> {
    const data = await api.get('/users');
    return data || [];
  },

  async save(user: User): Promise<User | null> {
    return await api.post('/users', user);
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/users/${id}`);
  }
};
