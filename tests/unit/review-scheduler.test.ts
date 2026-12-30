import { expect, test } from "vitest";
import { newSchedule, reviewSchedule, type Rating } from "@/modules/review/scheduler";

const NOW = new Date("2027-01-01T00:00:00Z");
const DAY = 24 * 60 * 60 * 1000;
const tomorrow = new Date(NOW.getTime() + DAY);

test("mục mới đến hạn sau đúng 1 ngày", async () => {
  expect((await newSchedule(NOW)).dueAt).toEqual(tomorrow);
});

test("càng khó nhớ thì quay lại càng sớm", async () => {
  const { state } = await newSchedule(NOW);
  const ratings: Rating[] = ["again", "hard", "good", "easy"];
  const due = await Promise.all(ratings.map(async (rating) => (await reviewSchedule(state, rating, tomorrow)).dueAt.getTime()));
  expect(due[0]).toBeGreaterThan(tomorrow.getTime());
  expect(due).toEqual([...due].sort((a, b) => a - b));
  expect(new Set(due).size).toBe(4);
});

test("nhớ nhiều lần thì khoảng cách dài dần, quên thì ngắn lại", async () => {
  let now = tomorrow;
  let { state } = await newSchedule(NOW);
  const gaps: number[] = [];
  for (const rating of ["good", "good", "good", "again"] as const) {
    const next = await reviewSchedule(state, rating, now);
    gaps.push(next.dueAt.getTime() - now.getTime());
    ({ state } = next);
    now = next.dueAt;
  }
  expect(gaps[1]).toBeGreaterThan(gaps[0]!);
  expect(gaps[2]).toBeGreaterThan(gaps[1]!);
  expect(gaps[3]).toBeLessThan(gaps[2]!);
});

test("lưu ra JSON rồi đọc lại không đổi kết quả", async () => {
  const { state } = await reviewSchedule((await newSchedule(NOW)).state, "good", tomorrow);
  const later = new Date(tomorrow.getTime() + 5 * DAY);
  const direct = await reviewSchedule(state, "good", later);
  const stored = await reviewSchedule(JSON.parse(JSON.stringify(state)), "good", later);
  expect(stored).toEqual(direct);
});
