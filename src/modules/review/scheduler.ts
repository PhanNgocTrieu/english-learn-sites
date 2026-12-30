import { DefaultScheduler, Rating as FsrsRating } from "ts-fsrs";
import type { REVIEW_RATINGS } from "../../db/schema";

export type Rating = (typeof REVIEW_RATINGS)[number];

/** Trạng thái FSRS ở dạng JSON. Các phần khác không đọc nội dung bên trong. */
export type ScheduleState = Record<string, unknown>;

const FIRST_DELAY_MS = 24 * 60 * 60 * 1000;
const GRADES = { again: FsrsRating.Again, hard: FsrsRating.Hard, good: FsrsRating.Good, easy: FsrsRating.Easy } as const;

const loading = DefaultScheduler();
type Scheduler = Awaited<typeof loading>;
type Card = ReturnType<Scheduler["newCard"]>;

const toJson = (value: object): ScheduleState => JSON.parse(JSON.stringify(value));

function toCard(state: ScheduleState): Card {
  const { dueAt, lastReviewAt } = state as { dueAt: string; lastReviewAt: string | null };
  return {
    ...(state as unknown as Card),
    dueAt: new Date(dueAt),
    lastReviewAt: lastReviewAt === null ? null : new Date(lastReviewAt),
  };
}

/** Lần sớm nhất nên gặp lại một câu vừa làm sai và vừa đọc giải thích. */
export const afterMiss = (now: Date) => new Date(now.getTime() + FIRST_DELAY_MS);

export async function newSchedule(now: Date): Promise<{ state: ScheduleState; dueAt: Date }> {
  return { state: toJson((await loading).newCard({ now })), dueAt: afterMiss(now) };
}

export async function reviewSchedule(
  state: ScheduleState,
  rating: Rating,
  now: Date,
): Promise<{ state: ScheduleState; dueAt: Date; log: ScheduleState }> {
  const { card, revlog } = (await loading).review({ card: toCard(state), grade: GRADES[rating], now });
  return { state: toJson(card), dueAt: card.dueAt, log: toJson(revlog) };
}
