import type { ItemView } from "@/modules/attempts/view";

type Answer = { selectedKey: string | null; marked: boolean };

type QuestionBoardProps = {
  items: ItemView[];
  answers: Record<number, Answer>;
  current: number;
  onSelect: (position: number) => void;
};

export function QuestionBoard({ items, answers, current, onSelect }: QuestionBoardProps) {
  const parts = Map.groupBy(items, ({ partName }) => partName);
  return (
    <div className="grid gap-5">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <li>Nền xanh: đã làm</li>
        <li>Nền trắng: chưa làm</li>
        <li>Dấu ★: đã đánh dấu</li>
      </ul>
      {[...parts].map(([name, partItems]) => (
        <section key={name} aria-label={name}>
          <h3 className="mb-2 font-medium">{name}</h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2">
            {partItems.flatMap(({ questions }) =>
              questions.map(({ position }) => {
                const { selectedKey, marked } = answers[position]!;
                return (
                  <button
                    key={position}
                    type="button"
                    onClick={() => onSelect(position)}
                    aria-current={position === current ? "true" : undefined}
                    aria-label={`Câu ${position}, ${selectedKey ? "đã làm" : "chưa làm"}${marked ? ", đã đánh dấu" : ""}`}
                    className={`relative min-h-11 rounded-md border tabular-nums ${selectedKey ? "border-accent bg-accent text-white" : "border-control bg-page"} ${position === current ? "outline-2 outline-offset-2 outline-ink" : ""}`}
                  >
                    {position}
                    {marked && (
                      <span aria-hidden="true" className="absolute top-0 right-1 text-xs">
                        ★
                      </span>
                    )}
                  </button>
                );
              }),
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
