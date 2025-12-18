
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import pg from 'pg';
const { Pool } = pg;
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Logging middleware
app.use((req: Request, res: Response, next: NextFunction) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// Neon Connection String
// Use the pooler address for raspy-resonance-43858980
const NEON_DB_URL = process.env.DATABASE_URL || 'postgresql://neondb_owner:npg_OG0iNsSmkH5T@ep-lucky-band-a1o99hor-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require';

const pool = new Pool({
  connectionString: NEON_DB_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

// --- Database Auto-Migration ---
const initializeDatabase = async () => {
  const client = await pool.connect();
  try {
    console.log('🔄 Checking Database Schema...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS app_users (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          role TEXT NOT NULL,
          avatar_url TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS benefits (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          limit_type TEXT,
          restrictions TEXT,
          waiting_period TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS policies (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          type TEXT,
          currency TEXT,
          coverage_limit NUMERIC(15, 2),
          copay NUMERIC(5, 2),
          premium JSONB,
          features TEXT[],
          benefits JSONB,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS premium_payers (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          type TEXT,
          address TEXT,
          contact_person TEXT,
          phone TEXT,
          email TEXT,
          tax_id TEXT,
          payment_terms TEXT,
          status TEXT DEFAULT 'Active',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS members (
          id TEXT PRIMARY KEY,
          user_id TEXT REFERENCES app_users(id),
          first_name TEXT NOT NULL,
          middle_name TEXT,
          last_name TEXT NOT NULL,
          email TEXT,
          id_number TEXT,
          dob DATE,
          marital_status TEXT,
          address TEXT,
          phone_number TEXT,
          gender TEXT,
          status TEXT DEFAULT 'Pending',
          banking_details JSONB,
          dependants JSONB DEFAULT '[]',
          agent_ids TEXT[] DEFAULT '{}',
          medical_history JSONB DEFAULT '{}',
          photo_url TEXT,
          application_form_url TEXT,
          premium_payer TEXT,
          premium_payer_id TEXT REFERENCES premium_payers(id),
          policy_id TEXT REFERENCES policies(id),
          join_date DATE,
          policy_end_date DATE,
          balance NUMERIC(15, 2) DEFAULT 0,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS claims (
          id TEXT PRIMARY KEY,
          member_id TEXT REFERENCES members(id),
          patient_name TEXT,
          member_name TEXT,
          provider_id TEXT,
          provider_name TEXT,
          service_date DATE,
          submission_date DATE DEFAULT CURRENT_DATE,
          diagnosis_code TEXT,
          procedure_code TEXT,
          amount_billed NUMERIC(15, 2),
          amount_approved NUMERIC(15, 2) DEFAULT 0,
          status TEXT DEFAULT 'Pending',
          description TEXT,
          notes TEXT,
          ai_analysis TEXT,
          captured_by TEXT,
          approved_by TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Database Schema Verified');
  } catch (err: any) {
    console.error('❌ Migration Error:', err.message);
  } finally {
    client.release();
  }
};

// --- API Routes ---

// Health Check
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// Auth
app.post('/api/login', async (req: Request, res: Response) => {
    const { email, password } = req.body;
    try {
        const result = await pool.query(
            'SELECT id, name, email, role, avatar_url as "avatarUrl" FROM app_users WHERE email = $1 AND password = $2', 
            [email, password]
        );
        if (result.rows.length > 0) res.json(result.rows[0]);
        else res.status(401).json({ error: 'Invalid credentials' });
    } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// Members
app.get('/api/members', async (req: Request, res: Response) => {
    try {
        const result = await pool.query(`
            SELECT *, user_id as "userId", first_name as "firstName", last_name as "lastName" FROM members ORDER BY created_at DESC
        `);
        res.json(result.rows);
    } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.post('/api/members', async (req: Request, res: Response) => {
    const m = req.body;
    const query = `
        INSERT INTO members (id, first_name, last_name, email, id_number, dob, marital_status, address, phone_number, gender, status, banking_details, dependants, agent_ids, medical_history, photo_url, application_form_url, premium_payer, premium_payer_id, policy_id, join_date, policy_end_date, balance)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23)
        ON CONFLICT (id) DO UPDATE SET first_name = EXCLUDED.first_name, last_name = EXCLUDED.last_name, status = EXCLUDED.status
        RETURNING *;
    `;
    const values = [m.id, m.firstName, m.lastName, m.email, m.idNumber, m.dob, m.maritalStatus, m.address, m.phoneNumber, m.gender, m.status, JSON.stringify(m.bankingDetails), JSON.stringify(m.dependants), m.agentIds, JSON.stringify(m.medicalHistory), m.photoUrl, m.applicationFormUrl, m.premiumPayer, m.premiumPayerId, m.policyId, m.joinDate, m.policyEndDate, m.balance || 0];
    try {
        const result = await pool.query(query, values);
        res.json(result.rows[0]);
    } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// Claims
app.get('/api/claims', async (req: Request, res: Response) => {
    try {
        const result = await pool.query('SELECT *, member_id as "memberId", patient_name as "patientName", provider_id as "providerId", provider_name as "providerName", amount_billed as "amountBilled", amount_approved as "amountApproved" FROM claims ORDER BY submission_date DESC');
        res.json(result.rows);
    } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.post('/api/claims', async (req: Request, res: Response) => {
    const c = req.body;
    const query = `INSERT INTO claims (id, member_id, patient_name, member_name, provider_id, provider_name, service_date, submission_date, diagnosis_code, procedure_code, amount_billed, amount_approved, status, description, notes, ai_analysis, captured_by) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17) RETURNING *`;
    try {
        const result = await pool.query(query, [c.id, c.memberId, c.patientName, c.memberName, c.providerId, c.providerName, c.serviceDate, c.submissionDate, c.diagnosisCode, c.procedureCode, c.amountBilled, c.amountApproved, c.status, c.description, c.notes, c.aiAnalysis, c.capturedBy]);
        res.json(result.rows[0]);
    } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// Benefits
app.get('/api/benefits', async (req: Request, res: Response) => {
    try {
        const result = await pool.query('SELECT *, limit_type as "limitType", waiting_period as "waitingPeriod" FROM benefits');
        res.json(result.rows);
    } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.post('/api/benefits', async (req: Request, res: Response) => {
    const b = req.body;
    try {
        await pool.query(
            'INSERT INTO benefits (id, name, description, limit_type, restrictions, waiting_period) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, description=EXCLUDED.description', 
            [b.id, b.name, b.description, b.limitType, b.restrictions || '', b.waitingPeriod || '']
        );
        res.json({ success: true });
    } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// Policies
app.get('/api/policies', async (req: Request, res: Response) => {
    try {
        const result = await pool.query('SELECT *, coverage_limit as "coverageLimit" FROM policies');
        res.json(result.rows);
    } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.post('/api/policies', async (req: Request, res: Response) => {
    const p = req.body;
    try {
        await pool.query(
            'INSERT INTO policies (id, name, type, currency, coverage_limit, copay, premium, features, benefits) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, premium=EXCLUDED.premium', 
            [p.id, p.name, p.type, p.currency, p.coverageLimit, p.copay, JSON.stringify(p.premium), p.features, JSON.stringify(p.benefits)]
        );
        res.json({ success: true });
    } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// Users
app.post('/api/users', async (req: Request, res: Response) => {
    const u = req.body;
    try {
        const result = await pool.query('INSERT INTO app_users (id, name, email, role, avatar_url, password) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name RETURNING *',
        [u.id, u.name, u.email, u.role, u.avatarUrl, u.password || 'demo-password']);
        res.json(result.rows[0]);
    } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/users', async (req: Request, res: Response) => {
    try {
        const result = await pool.query('SELECT id, name, email, role, avatar_url as "avatarUrl" FROM app_users');
        res.json(result.rows);
    } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// Static hosting and fallback
const staticPath = path.join(__dirname, '../client');
app.use(express.static(staticPath));
app.get('*', (req: Request, res: Response) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(staticPath, 'index.html'));
  }
});

app.listen(port, '0.0.0.0', async () => {
  console.log(`🚀 MediSure OS Backend listening on http://0.0.0.0:${port}`);
  await initializeDatabase();
});
