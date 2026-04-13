import Link from 'next/link';

import { NewLeadForm } from './components/new-lead-form';
import { StatusBadge } from './components/status-badge';
import { SummaryCard } from './components/summary-card';
import { apiFetch } from './lib/api';

interface LeadRow {
  id: string;
  name: string;
  company: string | null;
  source: string;
  contactChannel: string;
  status: string;
  createdAt: string;
}

interface DashboardSummary {
  leads: {
    totalLeads: number;
    qualifiedLeads: number;
    followupReadyLeads: number;
  };
  tasks: {
    queuedTasks: number;
    failedTasks: number;
    completedTasks: number;
  };
}

export default async function HomePage() {
  const [summary, leads] = await Promise.all([
    apiFetch<DashboardSummary>('/dashboard/agents/summary'),
    apiFetch<LeadRow[]>('/leads'),
  ]);

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-10">
      <section className="flex flex-col gap-3">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-700">
          Zona Sur Tech
        </p>
        <h1 className="text-4xl font-semibold text-slate-950">
          Multi-agent operations dashboard
        </h1>
        <p className="max-w-3xl text-base text-slate-600">
          Lead intake, qualification, follow-up recommendations, and full task traceability from one operator view.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-5">
        <SummaryCard label="Total leads" value={summary.leads.totalLeads} />
        <SummaryCard label="Qualified leads" value={summary.leads.qualifiedLeads} />
        <SummaryCard label="Follow-up ready" value={summary.leads.followupReadyLeads} />
        <SummaryCard label="Completed tasks" value={summary.tasks.completedTasks} />
        <SummaryCard label="Failed tasks" value={summary.tasks.failedTasks} tone="danger" />
      </section>

      <section className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Leads</h2>
              <p className="text-sm text-slate-500">
                Live operational queue with status and traceability.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-slate-500">
                <tr>
                  <th className="pb-3 font-medium">Lead</th>
                  <th className="pb-3 font-medium">Source</th>
                  <th className="pb-3 font-medium">Channel</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium">Opened</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leads.map((lead) => (
                  <tr key={lead.id} className="align-top">
                    <td className="py-4">
                      <Link href={`/leads/${lead.id}`} className="font-semibold text-slate-900">
                        {lead.name}
                      </Link>
                      <p className="text-slate-500">{lead.company ?? 'No company provided'}</p>
                    </td>
                    <td className="py-4 text-slate-600">{lead.source}</td>
                    <td className="py-4 text-slate-600">{lead.contactChannel}</td>
                    <td className="py-4">
                      <StatusBadge status={lead.status} />
                    </td>
                    <td className="py-4 text-slate-600">
                      {new Date(lead.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <NewLeadForm />
      </section>
    </main>
  );
}

