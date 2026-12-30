"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TextArea } from "@/components/ui/text-area";
import { TextField } from "@/components/ui/text-field";
import type { ContentOrigin, PartFormat } from "@/db/schema";
import type { ItemContent } from "@/modules/content/validation";
import { saveItemAction, type EditorError, type EditorTarget } from "./item-editor-actions";
import { ORIGIN_LABELS } from "./labels";

type Part = { code: string; format: PartFormat; choiceCount: number };
type QuestionForm = { stem: string; choices: string[]; answer: number; explanationVi: string };
type PassageForm = { title: string; kind: string; text: string };

const letter = (index: number) => String.fromCharCode(65 + index);

function emptyQuestion(part: Part): QuestionForm {
  return { stem: "", choices: Array.from({ length: part.choiceCount }, () => ""), answer: -1, explanationVi: "" };
}

const emptyPassage: PassageForm = { title: "", kind: "", text: "" };

function toForm(part: Part, content?: ItemContent) {
  return {
    passages:
      content?.passages.map((passage) => ({ ...passage, title: passage.title ?? "" })) ??
      (part.format === "sentence" ? [] : [emptyPassage]),
    questions: content?.questions.map(({ stem, choices, correctKey, explanationVi }) => ({
      stem,
      choices: choices.map(({ text }) => text),
      answer: choices.findIndex(({ key }) => key === correctKey),
      explanationVi,
    })) ?? [emptyQuestion(part)],
    glossary: content?.glossary.map(({ term, meaningVi }) => `${term}: ${meaningVi}`).join("\n") ?? "",
    source: {
      origin: content?.source.origin ?? null,
      name: content?.source.name ?? "",
      url: content?.source.url ?? "",
      license: content?.source.license ?? "",
      attributionRequired: content?.source.attributionRequired ?? false,
      attributionText: content?.source.attributionText ?? "",
    },
  };
}

type Form = ReturnType<typeof toForm>;

function toInput(part: Part, form: Form) {
  return {
    part: part.code,
    passages: form.passages,
    questions: form.questions.map(({ choices, answer, ...question }) => ({
      ...question,
      choices: Object.fromEntries(choices.map((text, index) => [letter(index), text])),
      answer: answer < 0 ? "" : letter(answer),
    })),
    glossary: form.glossary
      .split("\n")
      .filter((line) => line.trim())
      .map((line) => {
        const [term, ...meaning] = line.split(":");
        return { term, meaningVi: meaning.join(":") };
      }),
    source: { ...form.source, url: form.source.url.trim() || null },
  };
}

const replaceAt = <T,>(list: T[], index: number, value: T) => list.map((item, i) => (i === index ? value : item));

export function ItemEditor({ part, content, target }: { part: Part; content?: ItemContent; target: EditorTarget }) {
  const [form, setForm] = useState(() => toForm(part, content));
  const [error, setError] = useState<EditorError | null>(null);
  const [pending, startTransition] = useTransition();

  const setPassage = (index: number, change: Partial<PassageForm>) =>
    setForm({ ...form, passages: replaceAt(form.passages, index, { ...form.passages[index]!, ...change }) });
  const setQuestion = (index: number, change: Partial<QuestionForm>) =>
    setForm({ ...form, questions: replaceAt(form.questions, index, { ...form.questions[index]!, ...change }) });
  const setSource = (change: Partial<Form["source"]>) => setForm({ ...form, source: { ...form.source, ...change } });

  function submit(event: FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      // Lưu xong thì máy chủ chuyển trang; chỉ còn ở lại khi có lỗi.
      setError(await saveItemAction(target, toInput(part, form)));
    });
  }

  return (
    <form onSubmit={submit} noValidate className="grid max-w-3xl gap-10">
      {part.format !== "sentence" && (
        <section className="grid gap-6">
          <h2 className="text-xl font-semibold">Bài đọc</h2>
          {form.passages.map((passage, index) => (
            <fieldset key={index} className="grid gap-4 border-l-2 border-line pl-4">
              <legend className="sr-only">Bài đọc {index + 1}</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label={`Tiêu đề bài ${index + 1}`}
                  hint="Có thể bỏ trống"
                  value={passage.title}
                  onChange={(event) => setPassage(index, { title: event.target.value })}
                />
                <TextField
                  label={`Loại văn bản ${index + 1}`}
                  hint="Ví dụ: email, notice, article"
                  value={passage.kind}
                  onChange={(event) => setPassage(index, { kind: event.target.value })}
                />
              </div>
              <TextArea
                label={`Nội dung bài ${index + 1}`}
                hint={part.format === "cloze" ? "Ghi chỗ trống là [[1]], [[2]], khớp thứ tự câu hỏi" : undefined}
                lang="en"
                rows={10}
                value={passage.text}
                onChange={(event) => setPassage(index, { text: event.target.value })}
              />
            </fieldset>
          ))}
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => setForm({ ...form, passages: [...form.passages, emptyPassage] })}>
              Thêm bài đọc
            </Button>
            {form.passages.length > 1 && (
              <Button variant="secondary" onClick={() => setForm({ ...form, passages: form.passages.slice(0, -1) })}>
                Bớt bài cuối
              </Button>
            )}
          </div>
        </section>
      )}

      <section className="grid gap-8">
        <h2 className="text-xl font-semibold">Câu hỏi</h2>
        {form.questions.map((question, index) => (
          <div key={index} className="grid gap-4 border-l-2 border-line pl-4">
            <TextArea
              label={`Câu ${index + 1}`}
              hint={part.format === "cloze" ? "Có thể bỏ trống" : "Ghi chỗ trống là ______ nếu có"}
              lang="en"
              rows={2}
              value={question.stem}
              onChange={(event) => setQuestion(index, { stem: event.target.value })}
            />
            <fieldset className="grid gap-2">
              <legend className="mb-1 font-medium">Lựa chọn của câu {index + 1}, đánh dấu đáp án đúng</legend>
              {question.choices.map((text, choice) => (
                <div key={choice} className="flex items-center gap-3">
                  <label className="flex min-h-11 items-center gap-2 font-semibold">
                    <input
                      type="radio"
                      name={`answer-${index}`}
                      checked={question.answer === choice}
                      onChange={() => setQuestion(index, { answer: choice })}
                      aria-label={`Đáp án đúng câu ${index + 1} là ${letter(choice)}`}
                      className="size-5 accent-accent"
                    />
                    {letter(choice)}
                  </label>
                  <input
                    lang="en"
                    aria-label={`Câu ${index + 1}, lựa chọn ${letter(choice)}`}
                    value={text}
                    onChange={(event) =>
                      setQuestion(index, { choices: replaceAt(question.choices, choice, event.target.value) })
                    }
                    className="min-h-11 min-w-0 flex-1 rounded-md border border-control px-3"
                  />
                </div>
              ))}
            </fieldset>
            <TextArea
              label={`Giải thích câu ${index + 1}`}
              hint="Tiếng Việt: vì sao đáp án đúng"
              value={question.explanationVi}
              onChange={(event) => setQuestion(index, { explanationVi: event.target.value })}
            />
          </div>
        ))}
        {part.format !== "sentence" && (
          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              onClick={() => setForm({ ...form, questions: [...form.questions, emptyQuestion(part)] })}
            >
              Thêm câu hỏi
            </Button>
            {form.questions.length > 1 && (
              <Button variant="secondary" onClick={() => setForm({ ...form, questions: form.questions.slice(0, -1) })}>
                Bớt câu cuối
              </Button>
            )}
          </div>
        )}
      </section>

      <TextArea
        label="Từ vựng"
        hint="Mỗi dòng một từ, ví dụ: refund: khoản hoàn tiền"
        rows={4}
        value={form.glossary}
        onChange={(event) => setForm({ ...form, glossary: event.target.value })}
      />

      <section className="grid gap-4">
        <h2 className="text-xl font-semibold">Nguồn</h2>
        <label className="font-medium">
          Cách tạo
          <select
            value={form.source.origin ?? ""}
            onChange={(event) => setSource({ origin: (event.target.value || null) as ContentOrigin | null })}
            className="mt-1 block min-h-11 w-full rounded-md border border-control bg-page px-3 font-normal"
          >
            <option value="">Chưa chọn</option>
            {Object.entries(ORIGIN_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <TextField label="Tên nguồn" value={form.source.name} onChange={(event) => setSource({ name: event.target.value })} />
        <TextField
          label="Liên kết nguồn"
          hint="Có thể bỏ trống"
          type="url"
          value={form.source.url}
          onChange={(event) => setSource({ url: event.target.value })}
        />
        <TextField
          label="Giấy phép"
          value={form.source.license}
          onChange={(event) => setSource({ license: event.target.value })}
        />
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            checked={form.source.attributionRequired}
            onChange={(event) => setSource({ attributionRequired: event.target.checked })}
            className="size-5 accent-accent"
          />
          Giấy phép yêu cầu ghi nguồn cho người học thấy
        </label>
        {form.source.attributionRequired && (
          <TextField
            label="Dòng ghi nguồn"
            value={form.source.attributionText}
            onChange={(event) => setSource({ attributionText: event.target.value })}
          />
        )}
      </section>

      <div className="grid gap-4">
        <div aria-live="polite">
          {error && (
            <Notice tone="wrong" title={error.message}>
              {error.issues.length > 0 && (
                <ul className="list-disc pl-5">
                  {error.issues.map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                </ul>
              )}
            </Notice>
          )}
        </div>
        <Button type="submit" disabled={pending} className="justify-self-start">
          {pending ? "Đang lưu…" : "Lưu bản nháp"}
        </Button>
      </div>
    </form>
  );
}
