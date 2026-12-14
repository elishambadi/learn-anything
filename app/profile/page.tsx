import Link from "next/link";
import { headers } from "next/headers";
import { Award, BookOpen } from "lucide-react";
import { baseUrlFromHeaders } from "@/api/base-url";
import { getProfile, listAwards } from "@/badges/award";
import { isExpired } from "@/badges/openbadges";
import { Badge } from "@/ui/components/badge";
import { button } from "@/ui/components/button";
import { Card } from "@/ui/components/card";
import { EmptyState } from "@/ui/components/empty-state";
import { PageHeader } from "@/ui/components/page-header";
import { ProfileForm } from "@/ui/profile-form";
import { ThemeToggle } from "@/ui/theme-toggle";

export const dynamic = "force-dynamic";

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export default async function ProfilePage() {
  const profile = getProfile();
  const awards = listAwards();
  const base = baseUrlFromHeaders(await headers());
  const active = awards.filter((award) => !isExpired(award.expiresAt));

  return (
    <main className="container-page py-10 sm:py-14">
      <PageHeader
        back={{ href: "/", label: "Courses" }}
        title="Profile"
        meta={
          <span>
            {profile.displayName} · {active.length} active badge
            {active.length === 1 ? "" : "s"}
          </span>
        }
        actions={<ThemeToggle />}
      />

      <Card className="mt-8 p-4 sm:p-5">
        <ProfileForm
          displayName={profile.displayName}
          email={profile.email}
        />
      </Card>

      <section className="mt-10">
        <h2 className="t-heading mb-3">Badges</h2>

        {awards.length === 0 ? (
          <EmptyState
            icon={Award}
            title="No badges yet"
            description="Pass a final quiz with 80% or higher to earn one."
            action={
              <Link href="/" className={button({ variant: "secondary", size: "sm" })}>
                Browse courses
              </Link>
            }
          />
        ) : (
          <div className="space-y-2">
            {awards.map((award) => {
              const expired = isExpired(award.expiresAt);
              return (
                <Link
                  key={award.id}
                  href={`/badges/${award.id}`}
                  className="focus-ring block rounded-xl border border-line bg-surface transition-colors hover:bg-raised"
                >
                  <div className="flex items-center gap-4 p-4">
                    <img
                      src={`${base}/api/badges/classes/${award.topicId}/image`}
                      alt=""
                      width={56}
                      height={56}
                      className="h-14 w-14 shrink-0 rounded-lg"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium text-ink">
                          {award.name}
                        </p>
                        <Badge tone={expired ? "neutral" : "ok"}>
                          {expired ? "Expired" : "Valid"}
                        </Badge>
                      </div>
                      <p className="t-small mt-0.5 text-faint">
                        {formatDate(award.issuedAt)} → {formatDate(award.expiresAt)} ·{" "}
                        {award.score}/{award.total}
                      </p>
                    </div>
                    <BookOpen className="h-4 w-4 shrink-0 text-faint" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
