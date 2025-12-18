
const API_BASE_URL = '/api';

export const api = {
  get: async (endpoint: string) => {
    const url = `${API_BASE_URL}${endpoint}`;
    console.debug(`[API] GET ${url}`);
    try {
        const response = await fetch(url);
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || `API Error: ${response.status} ${response.statusText}`);
        }
        return await response.json();
    } catch (error: any) {
        console.error(`[API] GET ${url} FAILED:`, error.message);
        throw error;
    }
  },

  post: async (endpoint: string, body: any) => {
    const url = `${API_BASE_URL}${endpoint}`;
    console.debug(`[API] POST ${url}`, body);
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || `API Error: ${response.status} ${response.statusText}`);
        }
        return await response.json();
    } catch (error: any) {
        console.error(`[API] POST ${url} FAILED:`, error.message);
        throw error;
    }
  },

  login: async (credentials: { email: string; password: string }) => {
      return await api.post('/login', credentials);
  },

  put: async (endpoint: string, body: any) => {
    const url = `${API_BASE_URL}${endpoint}`;
    try {
        const response = await fetch(url, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || `API Error: ${response.statusText}`);
        }
        return await response.json();
    } catch (error: any) {
        console.error(`[API] PUT ${url} FAILED:`, error.message);
        throw error;
    }
  },

  delete: async (endpoint: string) => {
    const url = `${API_BASE_URL}${endpoint}`;
    try {
        const response = await fetch(url, { method: 'DELETE' });
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || `API Error: ${response.statusText}`);
        }
        return await response.json();
    } catch (error: any) {
        console.error(`[API] DELETE ${url} FAILED:`, error.message);
        throw error;
    }
  }
};
