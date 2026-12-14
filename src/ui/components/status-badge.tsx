import type { TopicRow } from "@/db/schema";
import { cn } from "@/ui/utils";

const STATUS: Record<
  TopicRow["status"],
  { label: string; dot: string; text: string }
> = {
  queued: { label: "Queued", dot: "bg-faint", text: "text-muted" },
  generating: { label: "Writing", dot: "bg-accent animate-pulse", text: "text-accent" },
  ready: { label: "Ready", dot: "bg-ok", text: "text-ok" },
  partial: { label: "Partial", dot: "bg-warn", text: "text-warn" },
  failed: { label: "Failed", dot: "bg-danger", text: "text-danger" },
};

export function StatusBadge({ status }: { status: TopicRow["status"] }) {
  const value = STATUS[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-[11px] font-medium",
        value.text,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", value.dot)} />
      {value.label}
    </span>
  );
}
