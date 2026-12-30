import { expect, test, vi } from "vitest";
import { AnswerQueue, type SendResult } from "@/lib/answer-queue";

function setup(send = vi.fn<(position: number, answer: string, ageMs: number) => Promise<SendResult>>()) {
  const data = new Map<string, string>();
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
  const clock = { now: 1_000 };
  const create = (attemptId = "a1") => new AnswerQueue<string>(attemptId, storage, send, () => clock.now);
  return { create, send, clock, data };
}

test("gửi được thì không còn gì chờ", async () => {
  const { create, send, data } = setup();
  send.mockResolvedValue("sent");
  const queue = create();
  queue.put(1, "A");
  expect(await queue.flush()).toBe(true);
  expect(send).toHaveBeenCalledWith(1, "A", 0, expect.any(Function));
  expect(queue.pending()).toEqual({});
  expect(data.size).toBe(0);
});

test("mất mạng thì giữ lại, kể cả sau khi tải lại trang, và gửi kèm thời gian đã chờ", async () => {
  const { create, send, clock } = setup();
  send.mockResolvedValueOnce("retry");
  const queue = create();
  queue.put(3, "B");
  expect(await queue.flush()).toBe(false);

  const reloaded = create();
  expect(reloaded.pending()).toEqual({ 3: "B" });
  expect(create("a2").pending()).toEqual({});

  clock.now += 7_000;
  send.mockResolvedValueOnce("sent");
  expect(await reloaded.flush()).toBe(true);
  expect(send).toHaveBeenLastCalledWith(3, "B", 7_000, expect.any(Function));
});

test("đổi lựa chọn trong lúc đang gửi: lựa chọn mới vẫn được gửi", async () => {
  const { create, send } = setup();
  const queue = create();
  send.mockImplementationOnce(async () => {
    queue.put(1, "C");
    return "sent";
  });
  send.mockResolvedValueOnce("sent");
  queue.put(1, "A");
  expect(await queue.flush()).toBe(true);
  expect(send.mock.calls.map(([, answer]) => answer)).toEqual(["A", "C"]);
});

test("máy chủ từ chối thì bỏ câu đó và gửi tiếp câu khác", async () => {
  const { create, send } = setup();
  send.mockResolvedValueOnce("rejected").mockResolvedValueOnce("sent");
  const queue = create();
  queue.put(1, "A");
  queue.put(2, "B");
  expect(await queue.flush()).toBe(true);
  expect(send).toHaveBeenCalledTimes(2);
});

test("nhiều lần gọi flush cùng lúc không gửi trùng", async () => {
  const { create, send } = setup();
  send.mockResolvedValue("sent");
  const queue = create();
  queue.put(1, "A");
  await Promise.all([queue.flush(), queue.flush()]);
  expect(send).toHaveBeenCalledTimes(1);
});

test("dữ liệu hỏng trong bộ nhớ trình duyệt được bỏ qua", () => {
  const { create, data } = setup();
  data.set("answers:a1", "{hỏng");
  expect(create().pending()).toEqual({});
});
