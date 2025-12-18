
import { api } from './api';
import { 
    MOCK_MEMBERS, MOCK_CLAIMS, MOCK_PROVIDERS, MOCK_USERS, 
    MOCK_POLICIES, MOCK_BENEFITS, MOCK_PROVIDER_DISCIPLINES, 
    MOCK_PREMIUM_PAYERS, MOCK_INVOICES 
} from './mockData';

export const seedingService = {
    async seedAll(): Promise<string> {
        try {
            let operationCount = 0;

            const pushData = async (endpoint: string, data: any[]) => {
                for (const item of data) {
                    await api.post(endpoint, item);
                    operationCount++;
                }
            };

            // Ensure the specific Admin user exists
            const adminUser = {
                id: 'USR-ADMIN-001',
                name: 'IT Admin',
                email: 'it@chimas.co.zw',
                password: 'Calm2025',
                role: 'ADMIN',
                avatarUrl: 'https://ui-avatars.com/api/?name=IT+Admin&background=0d9488&color=fff'
            };

            await api.post('/users', adminUser);
            operationCount++;

            await pushData('/benefits', MOCK_BENEFITS);
            await pushData('/policies', MOCK_POLICIES);
            await pushData('/users', MOCK_USERS);
            await pushData('/payers', MOCK_PREMIUM_PAYERS);
            await pushData('/members', MOCK_MEMBERS);
            await pushData('/providers', MOCK_PROVIDERS);
            
            const agents = [
                {
                    id: 'AGT-001',
                    name: 'Sarah Broker',
                    type: 'Broker',
                    nrcId: '63-223344-Y-23',
                    email: 'sarah@broker.com',
                    phone: '+263 777 111 222',
                    address: 'Harare CBD',
                    status: 'Active',
                    dateOnboarded: '2023-01-01',
                    commissionBalance: 1500,
                    bankDetails: { bankName: 'Stanbic', branchCode: '001', accountNumber: '100200300' }
                }
            ];
            await pushData('/agents', agents);

            return `Successfully seeded ${operationCount} records to Neon Database via API. Requested Admin account ready.`;
        } catch (error: any) {
            console.error("Seeding Error:", error);
            throw new Error(error.message);
        }
    }
};
