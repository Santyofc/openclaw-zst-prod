export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === 'failed'
      ? 'bg-red-100 text-red-700'
      : status === 'completed' || status === 'followup_ready'
        ? 'bg-emerald-100 text-emerald-700'
        : 'bg-amber-100 text-amber-700';

  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${tone}`}>
      {status.replaceAll('_', ' ')}
    </span>
  );
}

