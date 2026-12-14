"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/ui/components/button";
import { Field, Input } from "@/ui/components/field";

export function ProfileForm({
  displayName,
  email,
}: {
  displayName: string;
  email: string | null;
}) {
  const router = useRouter();
  const [name, setName] = useState(displayName);
  const [address, setAddress] = useState(email ?? "");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: name.trim(), email: address.trim() }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) throw new Error(data.error ?? "Could not save.");
      setSaved(true);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
      <Field label="Name">
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={60}
          placeholder="Your name"
          disabled={busy}
        />
      </Field>
      <Field label="Email" hint="Used only to hash your badge recipient.">
        <Input
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          type="email"
          maxLength={200}
          placeholder="you@example.com"
          disabled={busy}
        />
      </Field>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" variant="secondary" disabled={busy || !name.trim()}>
          {busy ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Saving
            </>
          ) : (
            "Save"
          )}
        </Button>
        {saved && <span className="t-small text-ok">Saved</span>}
        {error && <span className="t-small text-danger">{error}</span>}
      </div>
    </form>
  );
}
