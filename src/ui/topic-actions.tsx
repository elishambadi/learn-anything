"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/ui/components/button";

export function RetryButton({ topicId }: { topicId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function retry() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/topics/${topicId}/retry`, {
        method: "POST",
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) throw new Error(data.error ?? "Retry failed.");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Retry failed.");
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button onClick={retry} disabled={busy} size="sm" variant="secondary">
        <RotateCcw className="h-3.5 w-3.5" />
        {busy ? "Resuming" : "Resume"}
      </Button>
      {error && <span className="t-small text-danger">{error}</span>}
    </div>
  );
}

export function DeleteButton({ topicId }: { topicId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!window.confirm("Delete this course?")) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/topics/${topicId}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Delete failed.");
      router.push("/");
      router.refresh();
    } catch {
      setBusy(false);
    }
  }

  return (
    <Button
      onClick={remove}
      disabled={busy}
      size="icon"
      variant="ghost"
      aria-label="Delete course"
      title="Delete course"
      className="text-faint hover:text-danger"
    >
      <Trash2 className="h-4 w-4" />
    </Button>
  );
}
