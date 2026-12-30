"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnsweredChoices } from "@/components/content/answered-choices";
import { SaveWord } from "@/components/review/save-word";
import { wordSources } from "@/components/review/word-sources";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { AnswerQueue, browserStorage } from "@/lib/answer-queue";
import { callApi } from "@/lib/api-client";
import type { ConfirmedAnswer } from "@/modules/attempts/practice";
import type { AttemptView } from "@/modules/attempts/view";
import { ChoicePicker } from "./choice-picker";
import { QuestionLayout } from "./question-layout";
import { ReportButton } from "./report-button";
import { questionTitle } from "./question-title";

const RETRY_MS = 5_000;

type Result = ConfirmedAnswer & { selectedKey: string };

export function PracticePlayer({ attempt, notice }: { attempt: AttemptView; notice?: string }) {
  const router = useRouter();
  const steps = attempt.items.flatMap((item) => item.questions.map((question, index) => ({ item, question, index })));
  const [current, setCurrent] = useState(() =>
    Math.max(0, steps.findIndex(({ question }) => question.correctKey === undefined)),
  );
  const [results, setResults] = useState<Record<number, Result>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "waiting">("idle");
  const [error, setError] = useState<string | null>(null);
  const [queue] = useState(
    () =>
      new AnswerQueue<string>(attempt.id, browserStorage, async (position, selectedKey) => {
        const response = await callApi<ConfirmedAnswer>("PUT", `/api/attempts/${attempt.id}/questions/${position}`, {
          selectedKey,
        });
        if (response.status === "unreachable") return "retry";
        if (response.status === "error") {
          setError(response.message);
          return "rejected";
        }
        setResults((previous) => ({ ...previous, [position]: { ...response.data, selectedKey } }));
        return "sent";
      }),
  );
  const heading = useRef<HTMLHeadingElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);

  const { item, question, index } = steps[current]!;
  const result = results[question.position];
  const answered = steps.filter(({ question }) => question.correctKey !== undefined || results[question.position]).length;
  const isLast = current === steps.length - 1;

  async function send() {
    const done = await queue.flush();
    setStatus(done ? "idle" : "waiting");
  }

  // Câu đã chọn trước khi tải lại trang nhưng chưa gửi được.
  useEffect(() => {
    const [position, key] = Object.entries(queue.pending())[0] ?? [];
    if (!position) return;
    void queue.flush().then((done) => {
      if (!done) setSelected(key!);
      setStatus(done ? "idle" : "waiting");
    });
  }, [queue]);

  useEffect(() => {
    if (status !== "waiting") return;
    const retry = () => void queue.flush().then((done) => done && setStatus("idle"));
    const timer = setInterval(retry, RETRY_MS);
    window.addEventListener("online", retry);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", retry);
    };
  }, [queue, status]);

  // Sang câu mới thì đưa focus tới tiêu đề câu; không làm vậy khi vừa mở trang.
  const shown = useRef(current);
  useEffect(() => {
    if (shown.current === current) return;
    shown.current = current;
    heading.current?.focus({ preventScroll: true });
  }, [current]);

  // Có kết quả thì đưa focus tới nút tiếp theo, để làm hết lượt bằng bàn phím.
  useEffect(() => {
    if (result) nextButton.current?.focus({ preventScroll: true });
  }, [result]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!selected) {
      setError("Hãy chọn một đáp án.");
      return;
    }
    setError(null);
    setStatus("sending");
    queue.put(question.position, selected);
    void send();
  }

  function next() {
    if (isLast) {
      router.refresh();
      return;
    }
    setSelected(null);
    setError(null);
    setCurrent(current + 1);
    window.scrollTo({ top: 0 });
  }

  return (
    <>
      <header className="mb-6">
        <h1 className="text-lg font-semibold">{item.partName}</h1>
        <div className="mt-2 flex items-center gap-4">
          <progress
            aria-label="Tiến độ của lượt"
            value={answered}
            max={steps.length}
            className="h-2 flex-1 appearance-none overflow-hidden rounded-full bg-line [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-line [&::-webkit-progress-value]:bg-accent"
          />
          <span className="text-sm text-muted tabular-nums">
            Đã làm {answered}/{steps.length}
          </span>
        </div>
      </header>
      {notice && <Notice title={notice} className="mb-6" />}

      <QuestionLayout key={item.itemId} item={item}>
        <h2 ref={heading} tabIndex={-1} className="font-semibold outline-none">
          {questionTitle(item, index)}
        </h2>
        {question.stem && (
          <p lang="en" className="mt-1 text-lg">
            {question.stem}
          </p>
        )}

        {result ? (
          <div className="mt-4">
            <AnsweredChoices choices={question.choices} correctKey={result.correctKey} selectedKey={result.selectedKey} />
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 grid gap-5">
            <ChoicePicker
              legend={`Lựa chọn cho ${questionTitle(item, index)}`}
              name={`question-${question.position}`}
              choices={question.choices}
              value={selected}
              disabled={status !== "idle"}
              onChange={setSelected}
            />
            <Button type="submit" disabled={status !== "idle"} className="justify-self-start">
              {status === "idle" ? "Kiểm tra đáp án" : "Đang gửi…"}
            </Button>
          </form>
        )}

        <div aria-live="polite" className="mt-5 grid gap-4 empty:hidden">
          {error && <Notice tone="wrong" title={error} />}
          {status === "waiting" && (
            <Notice tone="notice" title="Chưa lưu được câu trả lời">
              <p>Câu trả lời đang được giữ trên máy và sẽ tự gửi khi có mạng.</p>
            </Notice>
          )}
          {result && (
            <Notice
              tone={result.isCorrect ? "correct" : "wrong"}
              title={result.isCorrect ? "Chính xác" : `Chưa đúng. Đáp án là ${result.correctKey}.`}
            >
              <p className="whitespace-pre-line">{result.explanationVi}</p>
            </Notice>
          )}
        </div>
        {result && (
          <Button ref={nextButton} onClick={next} className="mt-5">
            {isLast ? "Xem kết quả" : "Câu tiếp theo"}
          </Button>
        )}
        {result && (
          <div key={question.position} className="mt-3">
            <SaveWord
              glossary={result.glossary}
              texts={wordSources(item, ({ position, correctKey }) => results[position]?.correctKey ?? correctKey)}
            />
            <ReportButton attemptId={attempt.id} position={question.position} />
          </div>
        )}
      </QuestionLayout>
    </>
  );
}
