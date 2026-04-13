'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000';

export function NewLeadForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get('name') ?? ''),
      company: String(form.get('company') ?? ''),
      contactChannel: String(form.get('contactChannel') ?? ''),
      source: String(form.get('source') ?? ''),
      message: String(form.get('message') ?? ''),
      budgetHint: String(form.get('budgetHint') ?? ''),
      email: String(form.get('email') ?? ''),
    };

    try {
      const response = await fetch(`${API_BASE_URL}/api/leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Failed to create lead: ${response.status}`);
      }

      event.currentTarget.reset();
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : 'Unknown error',
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900">New lead intake</h2>
        <p className="text-sm text-slate-500">
          Creates a lead and immediately enqueues qualification.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <input name="name" required placeholder="Lead name" className="rounded-xl border border-slate-200 px-4 py-3" />
        <input name="company" placeholder="Company" className="rounded-xl border border-slate-200 px-4 py-3" />
        <input
          name="contactChannel"
          required
          placeholder="email | phone | whatsapp | linkedin"
          className="rounded-xl border border-slate-200 px-4 py-3"
        />
        <input name="source" required placeholder="website_form" className="rounded-xl border border-slate-200 px-4 py-3" />
        <input name="email" placeholder="Email" className="rounded-xl border border-slate-200 px-4 py-3 md:col-span-2" />
        <input name="budgetHint" placeholder="Budget hint" className="rounded-xl border border-slate-200 px-4 py-3 md:col-span-2" />
        <textarea
          name="message"
          required
          rows={4}
          placeholder="Inbound message"
          className="rounded-xl border border-slate-200 px-4 py-3 md:col-span-2"
        />
      </div>

      {error ? <p className="mt-4 text-sm text-red-700">{error}</p> : null}

      <button
        type="submit"
        disabled={pending}
        className="mt-5 inline-flex rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
      >
        {pending ? 'Creating...' : 'Create lead'}
      </button>
    </form>
  );
}

