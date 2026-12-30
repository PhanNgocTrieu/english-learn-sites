import { beforeEach, describe, expect, test } from "vitest";
import type { User } from "@/db/schema";
import { saveMockAnswer, startMock, submitMock } from "@/modules/attempts/mock";
import { confirmAnswer, startPractice } from "@/modules/attempts/practice";
import { getGoal, saveGoal, skipGoal } from "@/modules/progress/goals";
import { getPartStats, listFinishedMocks } from "@/modules/progress/stats";
import { getNextCard, rateCard } from "@/modules/review/cards";
import { sentenceItem } from "../content-factory";
import { partId, publishItems, setUpToeic } from "./content-helpers";
import { publishMiniForm } from "./mini-exam";
import { db } from "./setup";

const TOEIC = "toeic-reading";
const T0 = new Date("2027-01-01T00:00:00Z");
const at = (seconds: number) => new Date(T0.getTime() + seconds * 1000);

let admin: User;
let learner: User;

beforeEach(async () => {
  ({ admin, learner } = await setUpToeic());
});

const start = async (replaceExisting = false) =>
  (await startPractice(db, learner, { partId: await partId("5"), count: 5, replaceExisting }, T0)).attemptId;

describe("thống kê theo part", () => {
  test("chưa làm gì thì mọi part đều là 0", async () => {
    const stats = await getPartStats(db, learner, TOEIC);
    expect(stats.map(({ name }) => name.slice(0, 6))).toEqual(["Part 5", "Part 6", "Part 7"]);
    expect(stats.every(({ answered, correct }) => answered === 0 && correct === 0)).toBe(true);
  });

  test("gồm câu của lượt đang dở và lượt đã bị thay, không gồm câu chưa làm", async () => {
    await publishItems(admin, [sentenceItem(1), sentenceItem(2), sentenceItem(3)]);
    const first = await start();
    await confirmAnswer(db, learner, first, 1, "A", T0);
    const second = await start(true);
    await confirmAnswer(db, learner, second, 1, "B", T0);
    expect((await getPartStats(db, learner, TOEIC))[0]).toMatchObject({ answered: 2, correct: 1, questionCount: 3 });
    expect((await getPartStats(db, admin, TOEIC))[0]).toMatchObject({ answered: 0, correct: 0 });
  });

  test("bài thi thử chỉ tính sau khi nộp và không tính câu trống", async () => {
    const formId = await publishMiniForm(admin);
    const { attemptId } = await startMock(db, learner, formId, T0);
    await saveMockAnswer(db, learner, attemptId, 1, { selectedKey: "A", ageMs: 0 }, at(1));
    await saveMockAnswer(db, learner, attemptId, 2, { selectedKey: "B", ageMs: 0 }, at(2));
    const totals = async () => (await getPartStats(db, learner, "mini")).map(({ answered, correct }) => [answered, correct]);
    expect(await totals()).toEqual([[0, 0], [0, 0]]);
    expect(await listFinishedMocks(db, learner)).toEqual([]);
    await submitMock(db, learner, attemptId, at(3));
    expect(await totals()).toEqual([[2, 1], [0, 0]]);
    expect(await listFinishedMocks(db, learner)).toMatchObject([{ id: attemptId, correct: 1, total: 4, submittedAt: at(3) }]);
  });

  test("lần ôn tập không đổi tỉ lệ đúng", async () => {
    await publishItems(admin, [sentenceItem(1)]);
    await confirmAnswer(db, learner, await start(), 1, "B", T0);
    const { card } = await getNextCard(db, learner, at(86_400));
    await rateCard(db, learner, card!.id, { rating: "good", selectedKey: "A", expectedDueAt: card!.dueAt }, at(86_400));
    expect((await getPartStats(db, learner, TOEIC))[0]).toMatchObject({ answered: 1, correct: 0 });
  });
});

describe("mục tiêu", () => {
  const today = "2027-01-01";

  test("đặt, sửa, bỏ qua", async () => {
    expect(await getGoal(db, learner, TOEIC)).toBeNull();
    await skipGoal(db, learner, TOEIC);
    expect(await getGoal(db, learner, TOEIC)).toMatchObject({ targetScore: null, examDate: null, skippedAt: expect.any(Date) });
    await saveGoal(db, learner, TOEIC, { targetScore: 400, examDate: today }, today);
    expect(await getGoal(db, learner, TOEIC)).toMatchObject({ targetScore: 400, examDate: today, skippedAt: null });
    await saveGoal(db, learner, TOEIC, { targetScore: 450, examDate: null }, today);
    expect(await getGoal(db, learner, TOEIC)).toMatchObject({ targetScore: 450, examDate: null });
    await skipGoal(db, learner, TOEIC);
    expect(await getGoal(db, learner, TOEIC)).toMatchObject({ targetScore: null, examDate: null });
  });

  test.each([
    [{ targetScore: 3, examDate: null }, "targetScore"],
    [{ targetScore: 500, examDate: null }, "targetScore"],
    [{ targetScore: 402, examDate: null }, "targetScore"],
    [{ targetScore: 400, examDate: "2026-12-31" }, "examDate"],
    [{ targetScore: 400, examDate: "2027-02-30" }, "examDate"],
    [{ targetScore: null, examDate: null }, "targetScore"],
  ])("từ chối %j", async (input, field) => {
    expect(await saveGoal(db, learner, TOEIC, input, today)).toEqual({ [field]: expect.any(String) });
    expect(await getGoal(db, learner, TOEIC)).toBeNull();
  });
});
