
import { supabase } from './supabaseClient';
import { Member, Policy, BillingRun } from '../types';
import { payerService } from './payerService';
import { memberService } from './memberService';
import { policyService } from './policyService';

const calculateMemberPremium = (member: Member, policy: Policy): number => {
    let total = 0;
    // Principal
    const age = new Date().getFullYear() - new Date(member.dob).getFullYear();
    if (age >= 65) total += policy.premium.senior;
    else total += policy.premium.adult;

    // Dependants
    (member.dependants || []).forEach(dep => {
        const depAge = new Date().getFullYear() - new Date(dep.dob).getFullYear();
        if (depAge < 18 || dep.relationship === 'Child') total += policy.premium.child;
        else if (depAge >= 65) total += policy.premium.senior;
        else total += policy.premium.adult;
    });

    return total;
};

export const billingService = {
    getTargetGroupBillingDate(year: number, month: number): Date {
        let target = new Date(year, month, 10);
        const day = target.getDay();
        if (day === 6) target.setDate(target.getDate() + 2);
        else if (day === 0) target.setDate(target.getDate() + 1);
        return target;
    },

    async getBillingRuns(): Promise<BillingRun[]> {
        try {
            const { data } = await supabase.from('billing_runs').select('*').order('runDate', { ascending: false });
            return data as BillingRun[] || [];
        } catch {
            return [];
        }
    },

    async executeGroupBilling(billingPeriod: string): Promise<BillingRun> {
        const logs: string[] = [];
        let totalAmount = 0;
        let invoiceCount = 0;

        // 1. Check if run exists
        const existingRuns = await this.getBillingRuns();
        const existing = existingRuns.find(r => r.billingPeriod === billingPeriod && r.payerType === 'Group');
        if (existing && existing.status === 'Completed') {
            throw new Error(`Group billing for ${billingPeriod} already completed.`);
        }

        // 2. Fetch Data
        const [payers, allMembers, policies] = await Promise.all([
            payerService.getAll(),
            memberService.getAll(),
            policyService.getPolicies()
        ]);
        
        const runId = `RUN-${Date.now()}`;
        
        // 3. Process
        for (const payer of payers) {
            if (payer.type !== 'Group') continue;
            
            const payerMembers = allMembers.filter(m => m.premiumPayerId === payer.id);
            if (payerMembers.length === 0) {
                logs.push(`Skipped ${payer.name}: No active members.`);
                continue;
            }

            let payerTotal = 0;
            payerMembers.forEach(m => {
                const policy = policies.find(p => p.id === m.policyId);
                if (policy) {
                    payerTotal += calculateMemberPremium(m, policy);
                }
            });

            if (payerTotal > 0) {
                const invoicePayload = {
                    id: `INV-${Date.now()}-${payer.id.substring(0,3)}`,
                    payerId: payer.id,
                    invoiceDate: new Date().toISOString().split('T')[0],
                    dueDate: new Date(new Date().setDate(new Date().getDate() + 30)).toISOString().split('T')[0],
                    period: billingPeriod,
                    totalAmount: payerTotal,
                    paidAmount: 0,
                    status: 'Unpaid',
                    billingRunId: runId
                };
                // @ts-ignore
                await payerService.createInvoice(invoicePayload);
                totalAmount += payerTotal;
                invoiceCount++;
                logs.push(`Invoiced ${payer.name}: $${payerTotal}`);
            }
        }

        // 4. Save Run
        const runPayload: BillingRun = {
            id: runId,
            runDate: new Date().toISOString().split('T')[0],
            billingPeriod,
            payerType: 'Group',
            strategy: 'Monthly-10th',
            invoicesGenerated: invoiceCount,
            totalAmount,
            status: 'Completed',
            logs
        };

        await supabase.from('billing_runs').insert(runPayload);
        return runPayload;
    },

    async executeIndividualBilling(): Promise<BillingRun> {
        // Simplified Logic for Individual
        const today = new Date();
        const period = `${today.getFullYear()}-${today.getMonth() + 1}`;
        const runPayload: BillingRun = {
            id: `RUN-IND-${Date.now()}`,
            runDate: today.toISOString().split('T')[0],
            billingPeriod: period,
            payerType: 'Individual',
            strategy: 'Anniversary',
            invoicesGenerated: 0,
            totalAmount: 0,
            status: 'Completed',
            logs: ['Individual billing run simulation complete']
        };
        await supabase.from('billing_runs').insert(runPayload);
        return runPayload;
    }
};
