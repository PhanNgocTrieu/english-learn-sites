import { Icon } from "@/components/ui/icon";
import type { QuestionContent } from "@/modules/content/validation";

type QuestionAnswerProps = { number: number; question: QuestionContent };

/** Câu hỏi kèm đáp án và giải thích, dùng khi xem lại. Không dùng trước khi người học trả lời. */
export function QuestionAnswer({ number, question }: QuestionAnswerProps) {
  return (
    <section aria-label={`Câu ${number}`}>
      <h3 className="font-semibold">
        Câu {number}
        {question.stem && (
          <span lang="en" className="font-normal">
            {". "}
            {question.stem}
          </span>
        )}
      </h3>
      <ul className="mt-3 grid gap-2">
        {question.choices.map(({ key, text }) => {
          const correct = key === question.correctKey;
          return (
            <li
              key={key}
              className={`flex items-center gap-3 rounded-md border px-4 py-2 ${correct ? "border-correct bg-correct-soft" : "border-line"}`}
            >
              <span className="font-semibold">{key}</span>
              <span lang="en" className="flex-1">
                {text}
              </span>
              {correct && (
                <span className="flex items-center gap-1 text-sm font-medium text-correct">
                  <Icon name="correct" className="size-5" />
                  Đáp án đúng
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 max-w-prose whitespace-pre-line">
        <span className="font-medium">Giải thích: </span>
        {question.explanationVi || <span className="text-wrong">chưa có</span>}
      </p>
    </section>
  );
}
