import {
  BookOpen,
  Box,
  ChartColumn,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  GitBranch,
  Globe,
  Layers,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  Target,
  Workflow,
  Zap,
} from "lucide-react";
import type { ConceptIcon, CoreConcept } from "@/ai/schemas";
import { Badge } from "@/ui/components/badge";

const ICONS: Record<ConceptIcon, typeof Lightbulb> = {
  lightbulb: Lightbulb,
  layers: Layers,
  workflow: Workflow,
  shield: ShieldCheck,
  zap: Zap,
  target: Target,
  book: BookOpen,
  database: Database,
  clock: Clock,
  chart: ChartColumn,
  box: Box,
  "git-branch": GitBranch,
  globe: Globe,
  cpu: Cpu,
  check: CheckCircle2,
};

export function ConceptGrid({
  concepts,
  title = "Concepts",
  compact = false,
}: {
  concepts: CoreConcept[];
  title?: string;
  compact?: boolean;
}) {
  if (concepts.length === 0) return null;

  if (compact) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {concepts.map((concept) => {
          const Icon = ICONS[concept.icon] ?? Sparkles;
          return (
            <Badge key={concept.id} tone="neutral" title={concept.description}>
              <Icon className="h-3 w-3 text-faint" />
              {concept.title}
            </Badge>
          );
        })}
      </div>
    );
  }

  return (
    <section>
      <h2 className="t-label mb-2">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {concepts.map((concept) => {
          const Icon = ICONS[concept.icon] ?? Sparkles;
          return (
            <div key={concept.id} className="flex gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-raised">
                <Icon className="h-3.5 w-3.5 text-accent" />
              </span>
              <div className="min-w-0">
                <h3 className="text-[13px] font-medium text-ink">
                  {concept.title}
                </h3>
                <p className="t-small mt-0.5">{concept.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
