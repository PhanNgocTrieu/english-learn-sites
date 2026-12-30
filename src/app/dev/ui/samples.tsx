"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";

type Choice = { key: string; text: string; result?: { state: "correct" | "wrong"; label: string } };

const choices: Choice[] = [
  { key: "A", text: "by", result: { state: "correct", label: "Đáp án đúng" } },
  { key: "B", text: "until", result: { state: "wrong", label: "Bạn đã chọn" } },
  { key: "C", text: "since" },
  { key: "D", text: "during" },
];

const choiceStyles = {
  none: "border-line",
  correct: "border-correct bg-correct-soft",
  wrong: "border-wrong bg-wrong-soft",
};

export function UiSamples() {
  const [open, setOpen] = useState(false);
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <PageHeader title="Xem thử giao diện">Bản mẫu để góp ý, chưa phải màn hình làm bài thật.</PageHeader>

      <section aria-labelledby="question">
        <h2 id="question" className="text-muted">
          Part 5, câu 3 trên 10
        </h2>
        <p lang="en" className="mt-3 text-lg">
          The manager asked all employees to submit their reports ______ Friday.
        </p>
        <ul className="mt-5 grid gap-2">
          {choices.map(({ key, text, result }) => (
            <li
              key={key}
              className={`flex min-h-12 items-center gap-3 rounded-md border px-4 py-2 ${choiceStyles[result?.state ?? "none"]}`}
            >
              <span className="font-semibold">{key}</span>
              <span lang="en" className="flex-1">
                {text}
              </span>
              {result && (
                <span
                  className={`flex items-center gap-1 text-sm font-medium ${result.state === "correct" ? "text-correct" : "text-wrong"}`}
                >
                  <Icon name={result.state} className="size-5" />
                  {result.label}
                </span>
              )}
            </li>
          ))}
        </ul>
        <Notice tone="wrong" title="Chưa đúng. Đáp án là A." className="mt-5">
          <p>“By” chỉ hạn chót: nộp muộn nhất là thứ Sáu. “Until” dùng cho việc kéo dài liên tục tới một thời điểm.</p>
        </Notice>
        <Button className="mt-5">Câu tiếp theo</Button>
      </section>

      <section aria-labelledby="parts" className="mt-14 grid gap-5 border-t border-line pt-8">
        <h2 id="parts" className="text-xl font-semibold">
          Các thành phần khác
        </h2>
        <Notice tone="correct" title="Chính xác" />
        <Notice tone="notice" title="Chưa lưu được câu trả lời">
          <p>Câu trả lời đang được giữ trên máy và sẽ tự gửi khi có mạng.</p>
        </Notice>
        <TextField label="Điểm Reading mục tiêu" hint="Từ 5 đến 495, bội số của 5" inputMode="numeric" />
        <TextField label="Ngày thi" type="date" error="Ngày thi không được ở quá khứ." />
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary">Bỏ qua</Button>
          <Button onClick={() => setOpen(true)}>Nộp bài</Button>
        </div>
      </section>

      <Dialog
        open={open}
        title="Nộp bài?"
        onClose={() => setOpen(false)}
        actions={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Làm tiếp
            </Button>
            <Button onClick={() => setOpen(false)}>Nộp bài</Button>
          </>
        }
      >
        <p>Bạn còn 4 câu chưa trả lời. Sau khi nộp sẽ không sửa được nữa.</p>
      </Dialog>
    </main>
  );
}
