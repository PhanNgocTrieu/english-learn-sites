import { Attribution } from "@/components/content/attribution";
import { PassageView } from "@/components/content/passage-view";
import { QuestionAnswer } from "@/components/content/question-answer";
import { SaveWord } from "@/components/review/save-word";
import { wordSources } from "@/components/review/word-sources";
import type { ItemView } from "@/modules/attempts/view";
import { ReportButton } from "./report-button";
import { questionTitle } from "./question-title";

/** Xem lại các câu đã có kết quả, kèm bài đọc và giải thích. */
export function AttemptReview({ attemptId, items }: { attemptId: string; items: ItemView[] }) {
  return (
    <div className="divide-y divide-line">
      {items.map((item) => (
        <div key={item.itemId} className="grid gap-6 py-8 first:pt-0">
          {item.passages.length > 0 && (
            <details className="group">
              <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-accent underline underline-offset-4">
                Xem bài đọc
              </summary>
              <div className="mt-3">
                <PassageView passages={item.passages} />
              </div>
            </details>
          )}
          {item.questions.map(({ correctKey, explanationVi, ...question }, index) =>
            correctKey === undefined ? null : (
              <QuestionAnswer
                key={question.position}
                title={questionTitle(item, index)}
                question={{ ...question, correctKey, explanationVi: explanationVi ?? "" }}
                selectedKey={question.selectedKey}
              >
                <ReportButton attemptId={attemptId} position={question.position} />
              </QuestionAnswer>
            ),
          )}
          {item.questions.some(({ correctKey }) => correctKey !== undefined) && (
            <SaveWord glossary={item.glossary} texts={wordSources(item)} />
          )}
          <Attribution attribution={item.attribution} />
        </div>
      ))}
    </div>
  );
}
