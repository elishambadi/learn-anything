import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { AlertTriangle, ArrowUpRight, Download } from "lucide-react";
import { baseUrlFromHeaders } from "@/api/base-url";
import { getAward, getProfile } from "@/badges/award";
import { isExpired } from "@/badges/openbadges";
import { Badge } from "@/ui/components/badge";
import { button } from "@/ui/components/button";
import { Card } from "@/ui/components/card";
import { PageHeader } from "@/ui/components/page-header";
import { PrintButton } from "@/ui/print-button";
import { ThemeToggle } from "@/ui/theme-toggle";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(date);
}

export default async function BadgePage({ params }: Params) {
  const { id } = await params;
  const award = getAward(id);
  if (!award) notFound();

  const profile = getProfile();
  const base = baseUrlFromHeaders(await headers());
  const expired = isExpired(award.expiresAt);
  const assertionUrl = `${base}/api/badges/assertions/${award.id}`;

  return (
    <main className="container-page py-10 sm:py-14">
      <div className="no-print">
        <PageHeader
          back={{ href: "/profile", label: "Profile" }}
          title="Badge"
          actions={
            <>
              <PrintButton />
              <ThemeToggle />
            </>
          }
        />
      </div>

      {expired && (
        <Card className="no-print mt-6 flex items-start gap-3 border-warn/25 bg-warn-soft p-4">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
          <p className="t-small text-warn">
            This badge expired on {formatDate(award.expiresAt)}. Pass the quiz
            again to earn a new one.
          </p>
        </Card>
      )}

      <Card className="mt-8 overflow-hidden">
        <div className="flex flex-col items-center px-6 py-10 text-center sm:px-10">
          <img
            src={`${base}/api/badges/classes/${award.topicId}/image`}
            alt=""
            width={132}
            height={132}
            className="h-32 w-32 rounded-xl"
          />
          <p className="t-label mt-6">Certificate of completion</p>
          <h1 className="t-title mt-2 text-balance">{award.name}</h1>
          <p className="t-body mt-3">
            Awarded to{" "}
            <span className="font-medium text-ink">{profile.displayName}</span>{" "}
            for passing the final quiz with {award.score}/{award.total}.
          </p>

          <div className="mt-8 grid w-full max-w-md grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line text-left">
            <div className="bg-surface px-4 py-3">
              <p className="t-label">Issued</p>
              <p className="t-small mt-1 text-ink">{formatDate(award.issuedAt)}</p>
            </div>
            <div className="bg-surface px-4 py-3">
              <p className="t-label">Valid until</p>
              <p className="t-small mt-1 text-ink">{formatDate(award.expiresAt)}</p>
            </div>
            <div className="bg-surface px-4 py-3">
              <p className="t-label">Issuer</p>
              <p className="t-small mt-1 text-ink">Learn Anything</p>
            </div>
            <div className="bg-surface px-4 py-3">
              <p className="t-label">Standard</p>
              <p className="t-small mt-1 text-ink">Open Badges 2.0</p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <Badge tone={expired ? "neutral" : "ok"}>
              {expired ? "Expired" : "Valid for one year"}
            </Badge>
            <Badge tone="neutral">Hosted assertion</Badge>
          </div>

          <div className="no-print mt-8 flex flex-wrap items-center justify-center gap-2">
            <a
              href={assertionUrl}
              download={`badge-${award.id}.json`}
              className={button({ variant: "secondary", size: "sm" })}
            >
              <Download className="h-3.5 w-3.5" />
              Assertion JSON
            </a>
            <a
              href={assertionUrl}
              target="_blank"
              rel="noreferrer"
              className={button({ variant: "ghost", size: "sm" })}
            >
              Verify
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </Card>
    </main>
  );
}
