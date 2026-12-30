"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ChoicePicker } from "@/components/attempt/choice-picker";
import { QuestionLayout } from "@/components/attempt/question-layout";
import { AnsweredChoices } from "@/components/content/answered-choices";
import { Button, ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { callApi, UNREACHABLE_MESSAGE } from "@/lib/api-client";
import { formatDateTime } from "@/lib/format";
import type { AnswerResult } from "@/modules/attempts/practice";
import type { CardView } from "@/modules/review/cards";
import type { Rating } from "@/modules/review/scheduler";

const RATINGS: { value: Rating; label: string }[] = [
  { value: "again", label: "Quên" },
  { value: "hard", label: "Khó" },
  { value: "good", label: "Nhớ" },
  { value: "easy", label: "Dễ" },
];

/** Ngày giờ là chuỗi khi đến từ API và là Date khi đến từ máy chủ dựng trang. */
type Next = { card: CardView | null; remaining: number; nextDueAt: Date | string | null };

export function ReviewSession({ initial }: { initial: Next }) {
  const [{ card, remaining, nextDueAt }, setNext] = useState(initial);
  const [reviewed, setReviewed] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const answer = useRef<HTMLDivElement>(null);

  // Sang mục mới thì đưa focus tới tiêu đề; có đáp án thì đưa tới phần đáp án.
  const step = `${reviewed}-${revealed}`;
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    (revealed ? answer : heading).current?.focus({ preventScroll: revealed });
  }, [revealed, step]);

  async function check(event: FormEvent) {
    event.preventDefault();
    if (!selected) {
      setError("Hãy chọn một đáp án.");
      return;
    }
    setBusy(true);
    setError(null);
    const response = await callApi<AnswerResult>("POST", `/api/review/${card!.id}/check`, { selectedKey: selected });
    setBusy(false);
    if (response.status !== "ok") {
      setError(response.status === "error" ? response.message : UNREACHABLE_MESSAGE);
      return;
    }
    setResult(response.data);
    setRevealed(true);
  }

  async function rate(rating: Rating) {
    setBusy(true);
    setError(null);
    const rated = await callApi("POST", `/api/review/${card!.id}/rate`, {
      rating,
      expectedDueAt: card!.dueAt,
      ...(selected && { selectedKey: selected }),
    });
    // Mục vừa bị xóa hoặc bị gỡ thì bỏ qua và sang mục tiếp theo.
    const gone = rated.status === "error" && rated.code === "not_found";
    const next = rated.status === "ok" || gone ? await callApi<Next>("GET", "/api/review/next") : rated;
    setBusy(false);
    if (next.status !== "ok") {
      setError(next.status === "error" ? next.message : UNREACHABLE_MESSAGE);
      return;
    }
    setNext(next.data as Next);
    setReviewed(reviewed + 1);
    setSelected(null);
    setResult(null);
    setRevealed(false);
    window.scrollTo({ top: 0 });
  }

  if (!card) {
    return (
      <div>
        <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold outline-none">
          {reviewed > 0 ? `Đã ôn xong ${reviewed} mục` : "Chưa có mục nào đến hạn"}
        </h2>
        <p className="mt-2 max-w-prose text-muted">
          {nextDueAt
            ? `Mục tiếp theo đến hạn lúc ${formatDateTime(new Date(nextDueAt))}.`
            : "Câu trả lời sai và từ bạn lưu sẽ xuất hiện ở đây khi đến lúc ôn lại."}
        </p>
        <ButtonLink href="/practice" className="mt-6">
          Luyện đề
        </ButtonLink>
      </div>
    );
  }

  const errorNotice = (
    <div aria-live="polite" className="empty:hidden">
      {error && <Notice tone="wrong" title={error} />}
    </div>
  );
  const ratings = (
    <div role="group" aria-labelledby="rating-label">
      <p id="rating-label" className="mb-2 font-medium">
        Bạn nhớ mục này tới mức nào?
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {RATINGS.map(({ value, label }) => (
          <Button key={value} variant="secondary" disabled={busy} onClick={() => void rate(value)}>
            {label}
          </Button>
        ))}
      </div>
    </div>
  );

  return (
    <>
      <p className="mb-6 text-muted">Còn {remaining} mục đến hạn</p>
      {card.kind === "vocab" ? (
        <div className="grid max-w-2xl gap-5">
          <div>
            <h2 ref={heading} tabIndex={-1} lang="en" className="text-2xl font-semibold outline-none">
              {card.term}
            </h2>
            {card.context && (
              <p lang="en" className="mt-2 text-lg">
                {card.context}
              </p>
            )}
          </div>
          {revealed ? (
            <>
              <div ref={answer} tabIndex={-1} className="rounded-md bg-surface p-4 outline-none">
                <p className="text-sm text-muted">Nghĩa</p>
                <p className="text-lg">{card.meaningVi}</p>
              </div>
              {ratings}
            </>
          ) : (
            <Button onClick={() => setRevealed(true)} className="justify-self-start">
              Xem nghĩa
            </Button>
          )}
          {errorNotice}
        </div>
      ) : (
        <QuestionLayout key={`${card.id}-${reviewed}`} item={card.item}>
          <h2 ref={heading} tabIndex={-1} className="font-semibold outline-none">
            {card.item.partName}
            {!card.stem && `, chỗ trống (${card.questionIndex + 1})`}
          </h2>
          {card.stem && (
            <p lang="en" className="mt-1 text-lg">
              {card.stem}
            </p>
          )}
          {result ? (
            <div ref={answer} tabIndex={-1} className="mt-4 grid gap-5 outline-none">
              <AnsweredChoices choices={card.choices} correctKey={result.correctKey} selectedKey={selected} />
              <Notice
                tone={result.isCorrect ? "correct" : "wrong"}
                title={result.isCorrect ? "Chính xác" : `Chưa đúng. Đáp án là ${result.correctKey}.`}
              >
                <p className="whitespace-pre-line">{result.explanationVi}</p>
              </Notice>
              {result.isCorrect ? (
                ratings
              ) : (
                <div>
                  <p className="mb-3">Câu này sẽ sớm quay lại để bạn ôn thêm.</p>
                  <Button disabled={busy} onClick={() => void rate("again")}>
                    Tiếp tục
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={check} className="mt-4 grid gap-5">
              <ChoicePicker
                legend="Lựa chọn"
                name={`card-${card.id}`}
                choices={card.choices}
                value={selected}
                disabled={busy}
                onChange={setSelected}
              />
              <Button type="submit" disabled={busy} className="justify-self-start">
                {busy ? "Đang gửi…" : "Kiểm tra đáp án"}
              </Button>
            </form>
          )}
          <div className="mt-4">{errorNotice}</div>
        </QuestionLayout>
      )}
    </>
  );
}
