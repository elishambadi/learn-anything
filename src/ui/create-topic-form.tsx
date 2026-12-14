"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, Layers, Loader2 } from "lucide-react";
import { Button } from "@/ui/components/button";
import { Field, Textarea } from "@/ui/components/field";
import { Segmented } from "@/ui/components/segmented";

type Mode = "normal" | "deep";

const MODES = [
  { value: "normal", label: "Normal", hint: "~6 lessons", icon: BookOpen },
  { value: "deep", label: "Deep", hint: "12–20 lessons", icon: Layers },
] satisfies Array<{ value: Mode; label: string; hint: string; icon: typeof BookOpen }>;

export function CreateTopicForm() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState<Mode>("normal");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = prompt.trim();
    if (trimmed.length < 3 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed, mode }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        id?: string;
        error?: string;
      };
      if (!response.ok || !data.id) throw new Error(data.error ?? "Could not start.");
      router.push(`/topics/${data.id}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not start.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Topic">
        <Textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="e.g. How vaccines work"
          rows={3}
          maxLength={500}
          disabled={busy}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) submit(event);
          }}
        />
      </Field>

      <Segmented
        label="Depth"
        value={mode}
        options={MODES}
        onChange={setMode}
        disabled={busy}
      />

      {error && <p className="t-small text-danger">{error}</p>}

      <Button
        type="submit"
        size="lg"
        disabled={busy || prompt.trim().length < 3}
        className="w-full sm:w-auto"
      >
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Starting
          </>
        ) : (
          <>
            Create course
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </Button>
    </form>
  );
}
