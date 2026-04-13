import Link from 'next/link';
import { notFound } from 'next/navigation';

import { StatusBadge } from '../../components/status-badge';
import { apiFetch } from '../../lib/api';

interface LeadDetail {
  id: string;
  name: string;
  company: string | null;
  source: string;
  contactChannel: string;
  message: string;
  budgetHint: string | null;
  status: string;
  qualificationTask: {
    status: string;
    outputJson: Record<string, unknown> | null;
    errorJson: Record<string, unknown> | null;
    completedAt: string | null;
  } | null;
  followupPlan: {
    priority: string;
    channelRecommendation: string;
    suggestedNextMessage: string;
    internalNotes: string;
    followUpDueAt: string;
    status: string;
  } | null;
  tasks: Array<{
    id: string;
    agentKey: string;
    status: string;
    attempts: number;
    completedAt: string | null;
    errorJson: Record<string, unknown> | null;
  }>;
  events: Array<{
    id: string;
    eventType: string;
    createdAt: string;
  }>;
}

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let lead: LeadDetail;
  try {
    lead = await apiFetch<LeadDetail>(`/leads/${id}`);
  } catch {
    notFound();
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-10">
      <Link href="/" className="text-sm font-medium text-teal-700">
        Back to dashboard
      </Link>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Lead detail</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">{lead.name}</h1>
            <p className="mt-2 text-slate-600">
              {lead.company ?? 'No company provided'} · {lead.source} · {lead.contactChannel}
            </p>
          </div>
          <StatusBadge status={lead.status} />
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Inbound message</p>
            <p className="mt-2 text-sm text-slate-700">{lead.message}</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Budget hint</p>
            <p className="mt-2 text-sm text-slate-700">{lead.budgetHint ?? 'No budget hint provided'}</p>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Qualification result</h2>
          {lead.qualificationTask?.outputJson ? (
            <div className="mt-4 space-y-3 text-sm text-slate-700">
              {Object.entries(lead.qualificationTask.outputJson).map(([key, value]) => (
                <div key={key} className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{key}</p>
                  <p className="mt-2">{String(value)}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">Qualification has not completed yet.</p>
          )}
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Follow-up draft</h2>
          {lead.followupPlan ? (
            <div className="mt-4 space-y-4 text-sm text-slate-700">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Suggested next message</p>
                <p className="mt-2">{lead.followupPlan.suggestedNextMessage}</p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Channel</p>
                  <p className="mt-2">{lead.followupPlan.channelRecommendation}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Priority</p>
                  <p className="mt-2">{lead.followupPlan.priority}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 md:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Internal notes</p>
                  <p className="mt-2">{lead.followupPlan.internalNotes}</p>
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">Follow-up plan has not completed yet.</p>
          )}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Task status</h2>
          <div className="mt-4 space-y-3">
            {lead.tasks.map((task) => (
              <div key={task.id} className="rounded-2xl border border-slate-100 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-slate-900">{task.agentKey}</p>
                    <p className="text-xs text-slate-500">Attempts: {task.attempts}</p>
                  </div>
                  <StatusBadge status={task.status} />
                </div>
                {task.errorJson ? (
                  <p className="mt-3 text-sm text-red-700">
                    Failed: {String(task.errorJson.message ?? 'Unknown error')}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Audit trail</h2>
          <div className="mt-4 space-y-3">
            {lead.events.map((event) => (
              <div key={event.id} className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
                <p className="font-medium text-slate-900">{event.eventType}</p>
                <p className="mt-1 text-slate-500">
                  {new Date(event.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
