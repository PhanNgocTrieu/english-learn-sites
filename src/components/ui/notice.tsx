import type { ReactNode } from "react";
import { Icon } from "./icon";

const tones = {
  info: "bg-accent-soft text-accent-strong",
  correct: "bg-correct-soft text-correct",
  wrong: "bg-wrong-soft text-wrong",
  notice: "bg-notice-soft text-notice",
};

type NoticeProps = { tone?: keyof typeof tones; title: string; children?: ReactNode; className?: string };

/** Ý nghĩa luôn nằm trong icon và tiêu đề, không chỉ trong màu. */
export function Notice({ tone = "info", title, children, className = "" }: NoticeProps) {
  return (
    <div className={`flex gap-3 rounded-md p-4 ${tones[tone]} ${className}`}>
      <Icon name={tone} />
      <div>
        <p className="font-semibold">{title}</p>
        {children && <div className="text-ink">{children}</div>}
      </div>
    </div>
  );
}
