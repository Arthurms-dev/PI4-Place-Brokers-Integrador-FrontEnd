import { cn } from "@/lib/cn";
import { STATUS_BY_VALUE } from "@/lib/leads";

export function LeadStatusBadge({ status }) {
  const info = STATUS_BY_VALUE[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 whitespace-nowrap text-sm text-ink-2",
      )}
    >
      <span aria-hidden="true" className={cn("size-2 rounded-full", info?.dot)} />
      {info?.label ?? status}
    </span>
  );
}