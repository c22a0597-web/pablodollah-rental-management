const STATUS_STYLES: Record<string, string> = {
  Pending: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Confirmed: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  Completed: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Cancelled: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  Unpaid: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  'Deposit Paid': 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  'Partially Paid': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  'Fully Paid': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Draft: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  Sent: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  Accepted: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Expired: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Rejected: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  super_admin: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  staff: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  personal: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  event: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  mixed: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  addon: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
};

const LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  staff: 'Staff',
  personal: 'Personal',
  event: 'Event',
  mixed: 'Personal + Event',
  addon: 'Add-on',
};

export function StatusBadge({ status, className = '' }: { status: string; className?: string }) {
  const style = STATUS_STYLES[status] || 'bg-slate-500/15 text-slate-300 border-slate-500/30';
  const label = LABELS[status] || status;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${style} ${className}`}
    >
      {label}
    </span>
  );
}
