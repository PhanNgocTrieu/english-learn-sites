import type { ReactNode } from "react";
import type { Choice } from "@/db/schema";
import { AnsweredChoices } from "./answered-choices";

type QuestionAnswerProps = {
  title: string;
  question: { stem: string; choices: Choice[]; correctKey: string; explanationVi: string };
  /** Bỏ trống khi xem nội dung ở trang quản trị; `null` nghĩa là người học không trả lời. */
  selectedKey?: string | null;
  children?: ReactNode;
};

/** Câu hỏi kèm đáp án và giải thích. Không dùng trước khi người học trả lời. */
export function QuestionAnswer({ title, question, selectedKey, children }: QuestionAnswerProps) {
  return (
    <section aria-label={title}>
      <h3 className="font-semibold">
        {title}
        {selectedKey === null && <span className="font-medium text-wrong">: Chưa trả lời</span>}
      </h3>
      {question.stem && (
        <p lang="en" className="mt-1 max-w-prose">
          {question.stem}
        </p>
      )}
      <div className="mt-3">
        <AnsweredChoices choices={question.choices} correctKey={question.correctKey} selectedKey={selectedKey} />
      </div>
      <p className="mt-3 max-w-prose whitespace-pre-line">
        <span className="font-medium">Giải thích: </span>
        {question.explanationVi || <span className="text-wrong">chưa có</span>}
      </p>
      {children}
    </section>
  );
}
