import { Icon } from "@/components/ui/icon";
import type { Choice } from "@/db/schema";

type AnsweredChoicesProps = { choices: Choice[]; correctKey: string; selectedKey?: string | null };

/** Các lựa chọn sau khi đã có kết quả. Đúng/sai luôn có icon và chữ, không chỉ có màu. */
export function AnsweredChoices({ choices, correctKey, selectedKey }: AnsweredChoicesProps) {
  return (
    <ul className="grid gap-2">
      {choices.map(({ key, text }) => {
        const correct = key === correctKey;
        const chosen = key === selectedKey;
        const style = correct ? "border-correct bg-correct-soft" : chosen ? "border-wrong bg-wrong-soft" : "border-line";
        return (
          <li key={key} className={`flex min-h-12 flex-wrap items-center gap-x-3 rounded-md border px-4 py-2 ${style}`}>
            <span className="font-semibold">{key}</span>
            <span lang="en" className="min-w-0 flex-1 basis-32">
              {text}
            </span>
            {(correct || chosen) && (
              <span
                className={`flex items-center gap-1 text-sm font-medium ${correct ? "text-correct" : "text-wrong"}`}
              >
                <Icon name={correct ? "correct" : "wrong"} className="size-5" />
                {correct ? (chosen ? "Bạn chọn đúng" : "Đáp án đúng") : "Bạn đã chọn"}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
