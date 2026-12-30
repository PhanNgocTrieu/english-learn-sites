"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/notice";
import { AnswerQueue, browserStorage } from "@/lib/answer-queue";
import { callApi } from "@/lib/api-client";
import type { SavedAnswer } from "@/modules/attempts/mock";
import type { AttemptView } from "@/modules/attempts/view";
import { ChoicePicker } from "../choice-picker";
import { QuestionLayout } from "../question-layout";
import { questionTitle } from "../question-title";
import { Countdown } from "./countdown";
import { QuestionBoard } from "./question-board";

const RETRY_MS = 5_000;

type Change = { selectedKey?: string | null; marked?: boolean };
type Answer = { selectedKey: string | null; marked: boolean };

export function MockPlayer({ attempt, remainingMs }: { attempt: AttemptView; remainingMs: number }) {
  const router = useRouter();
  const steps = attempt.items.flatMap((item) => item.questions.map((question, index) => ({ item, question, index })));
  const [answers, setAnswers] = useState<Record<number, Answer>>(() =>
    Object.fromEntries(steps.map(({ question: { position, selectedKey, marked } }) => [position, { selectedKey, marked }])),
  );
  const [current, setCurrent] = useState(0);
  const [dialog, setDialog] = useState<"board" | "submit" | null>(null);
  const [saving, setSaving] = useState<"saved" | "saving" | "waiting">("saved");
  const [ending, setEnding] = useState<"no" | "submitting" | "waiting" | "done">("no");
  // Hạn nộp quy về đồng hồ của trình duyệt; giờ thiết bị sai cũng không ảnh hưởng.
  const [endsAt, setEndsAt] = useState(() => Date.now() + remainingMs);
  const [late, setLate] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  const [queue] = useState(
    () =>
      new AnswerQueue<Change>(attempt.id, browserStorage, async (position, change, ageMs, isLatest) => {
        const response = await callApi<SavedAnswer>("PUT", `/api/attempts/${attempt.id}/questions/${position}`, {
          ...change,
          ageMs,
        });
        if (response.status === "unreachable") return "retry";
        if (response.status === "error") {
          if (response.code === "deadline_passed") setLate(true);
          return "rejected";
        }
        // Thiết bị khác có thể đã chọn sau; hiển thị đúng giá trị máy chủ đang giữ, trừ khi vừa đổi tiếp ở đây.
        const { selectedKey, marked } = response.data;
        if (isLatest()) {
          setAnswers((previous) => ({ ...previous, [position]: { selectedKey, marked } }));
        }
        return "sent";
      }),
  );

  const { item, question, index } = steps[current]!;
  const answer = answers[question.position]!;
  const answeredCount = Object.values(answers).filter(({ selectedKey }) => selectedKey !== null).length;
  const unanswered = steps.length - answeredCount;

  const flush = useCallback(async () => {
    const done = await queue.flush();
    setSaving(done ? "saved" : "waiting");
    return done;
  }, [queue]);

  const submit = useCallback(async () => {
    setDialog(null);
    setEnding("submitting");
    const flushed = await flush();
    const response = flushed ? await callApi("POST", `/api/attempts/${attempt.id}/submit`) : null;
    if (!response || response.status === "unreachable") {
      setEnding("waiting");
      return;
    }
    setEnding("done");
  }, [attempt.id, flush]);

  useEffect(() => {
    if (ending === "done") router.replace(`/attempts/${attempt.id}/result${late ? "?late=1" : ""}`);
  }, [attempt.id, ending, late, router]);

  // Lựa chọn chưa gửi được từ trước khi tải lại trang.
  useEffect(() => {
    const pending = queue.pending();
    if (Object.keys(pending).length === 0) return;
    void queue.flush().then((done) => {
      setAnswers((previous) => {
        const next = { ...previous };
        for (const [position, change] of Object.entries(queue.pending())) {
          next[Number(position)] = { ...next[Number(position)]!, ...change };
        }
        return next;
      });
      setSaving(done ? "saved" : "waiting");
    });
  }, [queue]);

  useEffect(() => {
    if (saving !== "waiting" && ending !== "waiting") return;
    const retry = () => void (ending === "waiting" ? submit() : flush());
    const timer = setInterval(retry, RETRY_MS);
    window.addEventListener("online", retry);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", retry);
    };
  }, [ending, flush, saving, submit]);

  // Máy vừa ngủ dậy hoặc vừa quay lại tab: hỏi lại máy chủ thời gian còn lại.
  useEffect(() => {
    const sync = async () => {
      if (document.visibilityState !== "visible") return;
      const response = await callApi<{ status: string; deadlineAt: string; serverNow: string }>(
        "GET",
        `/api/attempts/${attempt.id}`,
      );
      if (response.status !== "ok") return;
      if (response.data.status === "submitted") router.replace(`/attempts/${attempt.id}/result`);
      else setEndsAt(Date.now() + Date.parse(response.data.deadlineAt) - Date.parse(response.data.serverNow));
    };
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [attempt.id, router]);

  const shown = useRef(current);
  useEffect(() => {
    if (shown.current === current) return;
    shown.current = current;
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [current]);

  function change(update: Change) {
    const { position } = question;
    setAnswers((previous) => ({ ...previous, [position]: { ...previous[position]!, ...update } }));
    queue.put(position, { ...queue.pending()[position], ...update });
    setSaving((state) => (state === "waiting" ? state : "saving"));
    void flush();
  }

  if (ending !== "no") {
    return (
      <div role="status">
        <Notice
          tone={ending === "waiting" ? "notice" : "info"}
          title={ending === "waiting" ? "Đang chờ mạng để nộp bài" : "Đang nộp bài…"}
        >
          {ending === "waiting" && (
            <p>
              Đừng đóng trang này. Bài sẽ tự nộp khi có mạng. Lựa chọn tới máy chủ sau khi hết giờ sẽ không được tính.
            </p>
          )}
        </Notice>
      </div>
    );
  }

  return (
    <>
      <h1 className="sr-only">Thi thử</h1>
      <div className="sticky top-0 z-10 -mx-4 mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-page px-4 py-3 md:mx-0 md:px-0">
        <Countdown endsAt={endsAt} onExpire={() => void submit()} />
        <span className="flex-1 text-sm text-muted">
          Đã làm {answeredCount}/{steps.length}
        </span>
        <Button variant="secondary" onClick={() => setDialog("board")}>
          Bảng câu
        </Button>
        <Button onClick={() => setDialog("submit")}>Nộp bài</Button>
      </div>

      <p className="mb-4 text-muted">{item.partName}</p>
      <QuestionLayout key={item.itemId} item={item}>
        <h2 ref={heading} tabIndex={-1} className="font-semibold outline-none">
          {questionTitle(item, index)}
        </h2>
        {question.stem && (
          <p lang="en" className="mt-1 text-lg">
            {question.stem}
          </p>
        )}
        <div className="mt-4">
          <ChoicePicker
            legend={`Lựa chọn cho ${questionTitle(item, index)}`}
            name={`question-${question.position}`}
            choices={question.choices}
            value={answer.selectedKey}
            onChange={(selectedKey) => change({ selectedKey })}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-6">
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              checked={answer.marked}
              onChange={(event) => change({ marked: event.target.checked })}
              className="size-5 accent-accent"
            />
            Đánh dấu để xem lại
          </label>
          {answer.selectedKey && (
            <button
              type="button"
              onClick={() => change({ selectedKey: null })}
              className="min-h-11 text-accent underline underline-offset-4"
            >
              Bỏ chọn
            </button>
          )}
        </div>
        <div className="mt-5 flex gap-3">
          <Button variant="secondary" disabled={current === 0} onClick={() => setCurrent(current - 1)}>
            Câu trước
          </Button>
          <Button variant="secondary" disabled={current === steps.length - 1} onClick={() => setCurrent(current + 1)}>
            Câu sau
          </Button>
        </div>
        <div role="status" className="mt-5">
          {saving === "waiting" ? (
            <Notice tone="notice" title="Chưa lưu được">
              <p>Lựa chọn đang được giữ trên máy và sẽ tự gửi khi có mạng. Nếu tới sau khi hết giờ thì không được tính.</p>
            </Notice>
          ) : (
            <p className="text-sm text-muted">{saving === "saving" ? "Đang lưu…" : "Đã lưu"}</p>
          )}
        </div>
      </QuestionLayout>

      <Dialog
        open={dialog === "board"}
        title="Bảng câu"
        onClose={() => setDialog(null)}
        actions={
          <Button variant="secondary" onClick={() => setDialog(null)}>
            Đóng
          </Button>
        }
      >
        <QuestionBoard
          items={attempt.items}
          answers={answers}
          current={question.position}
          onSelect={(position) => {
            setDialog(null);
            setCurrent(steps.findIndex(({ question }) => question.position === position));
          }}
        />
      </Dialog>
      <Dialog
        open={dialog === "submit"}
        title="Nộp bài?"
        onClose={() => setDialog(null)}
        actions={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>
              Làm tiếp
            </Button>
            <Button onClick={() => void submit()}>Nộp bài</Button>
          </>
        }
      >
        <p>
          {unanswered > 0 ? `Bạn còn ${unanswered} câu chưa trả lời. ` : "Bạn đã trả lời mọi câu. "}
          Sau khi nộp sẽ không sửa được nữa.
        </p>
      </Dialog>
    </>
  );
}
