import type { LucideIcon } from "lucide-react";
import type * as React from "react";
import { Card } from "@/ui/components/card";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center px-6 py-10 text-center">
      {Icon && <Icon className="h-5 w-5 text-faint" />}
      <p className="t-small mt-3 font-medium text-ink">{title}</p>
      {description && <p className="t-small mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}
