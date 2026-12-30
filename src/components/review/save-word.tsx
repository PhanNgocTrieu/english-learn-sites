"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { TextArea } from "@/components/ui/text-area";
import { TextField } from "@/components/ui/text-field";
import type { GlossaryEntry } from "@/db/schema";
import { callApi, UNREACHABLE_MESSAGE } from "@/lib/api-client";
import { findContext } from "./find-context";

const EMPTY = { term: "", meaningVi: "", context: "" };

type SaveWordProps = {
  glossary: GlossaryEntry[];
  /** Các đoạn văn để tìm câu chứa từ. */
  texts: string[];
};

export function SaveWord({ glossary, texts }: SaveWordProps) {
  const formId = useId();
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState(EMPTY);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const field = (name: keyof typeof EMPTY) => ({
    name,
    value: word[name],
    onChange: (event: { target: { value: string } }) => setWord((previous) => ({ ...previous, [name]: event.target.value })),
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!word.term.trim() || !word.meaningVi.trim()) {
      setError("Hãy điền từ và nghĩa.");
      return;
    }
    setSending(true);
    setError(null);
    const response = await callApi<{ created: boolean }>("POST", "/api/review/vocab", word);
    setSending(false);
    if (response.status !== "ok") {
      setError(response.status === "error" ? response.message : UNREACHABLE_MESSAGE);
      return;
    }
    setSaved(response.data.created ? `Đã lưu “${word.term.trim()}”.` : `“${word.term.trim()}” đã có trong danh sách ôn.`);
    setWord(EMPTY);
    setOpen(false);
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setSaved(null);
          setOpen(true);
        }}
        className="min-h-11 text-accent underline underline-offset-4"
      >
        Lưu từ để ôn
      </button>
      <p role="status" className="text-sm text-muted empty:hidden">
        {saved}
      </p>
      <Dialog
        open={open}
        title="Lưu từ để ôn"
        onClose={() => setOpen(false)}
        actions={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form={formId} disabled={sending}>
              Lưu từ
            </Button>
          </>
        }
      >
        <form id={formId} onSubmit={submit} className="grid gap-4">
          {glossary.length > 0 && (
            <fieldset>
              <legend className="font-medium">Từ trong bài</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {glossary.map(({ term, meaningVi }) => (
                  <button
                    key={term}
                    type="button"
                    lang="en"
                    onClick={() => setWord({ term, meaningVi, context: findContext(texts, term) })}
                    className="min-h-11 rounded-md border border-control px-3 hover:bg-surface"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <TextField label="Từ hoặc cụm từ" maxLength={100} lang="en" autoComplete="off" {...field("term")} />
          <TextField label="Nghĩa tiếng Việt" maxLength={300} autoComplete="off" {...field("meaningVi")} />
          <TextArea label="Câu chứa từ" hint="Có thể bỏ trống" maxLength={500} lang="en" {...field("context")} />
          {error && (
            <p role="alert" className="text-wrong">
              {error}
            </p>
          )}
        </form>
      </Dialog>
    </div>
  );
}
