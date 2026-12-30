/** `retry`: chưa tới được máy chủ, giữ lại. `rejected`: máy chủ từ chối, gửi lại cũng vô ích. */
export type SendResult = "sent" | "retry" | "rejected";

type Storage = Pick<globalThis.Storage, "getItem" | "setItem" | "removeItem">;
type Entry<T> = { answer: T; at: number };

/**
 * Câu trả lời chưa gửi được của một lượt làm. Được lưu trong trình duyệt nên còn lại sau khi tải lại trang.
 * Mỗi câu chỉ giữ lựa chọn mới nhất.
 */
export class AnswerQueue<T> {
  private readonly entries: Map<number, Entry<T>>;
  private readonly storageKey: string;
  private running: Promise<boolean> | null = null;

  constructor(
    attemptId: string,
    private readonly storage: Storage,
    private readonly send: (
      position: number,
      answer: T,
      ageMs: number,
      /** `false` khi người học đã đổi lựa chọn trong lúc chờ gửi. */
      isLatest: () => boolean,
    ) => Promise<SendResult>,
    private readonly now: () => number = Date.now,
  ) {
    this.storageKey = `answers:${attemptId}`;
    this.entries = this.load();
  }

  put(position: number, answer: T): void {
    this.entries.set(position, { answer, at: this.now() });
    this.save();
  }

  pending(): Record<number, T> {
    return Object.fromEntries([...this.entries].map(([position, { answer }]) => [position, answer]));
  }

  /** Gửi mọi câu đang chờ. Trả về `true` khi không còn gì chờ. */
  flush(): Promise<boolean> {
    this.running ??= this.sendAll().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  private async sendAll(): Promise<boolean> {
    for (;;) {
      const next = this.entries.entries().next().value;
      if (!next) return true;
      const [position, entry] = next;
      const isLatest = () => this.entries.get(position) === entry;
      const result = await this.send(position, entry.answer, Math.max(0, this.now() - entry.at), isLatest);
      if (result === "retry") return false;
      // Người học có thể đã đổi lựa chọn trong lúc chờ; khi đó giữ lại để gửi tiếp.
      if (isLatest()) this.entries.delete(position);
      this.save();
    }
  }

  private load(): Map<number, Entry<T>> {
    try {
      return new Map(JSON.parse(this.storage.getItem(this.storageKey) ?? "[]"));
    } catch {
      return new Map();
    }
  }

  private save(): void {
    try {
      if (this.entries.size === 0) this.storage.removeItem(this.storageKey);
      else this.storage.setItem(this.storageKey, JSON.stringify([...this.entries]));
    } catch {
      // Trình duyệt chặn hoặc hết chỗ lưu: vẫn còn bản trong bộ nhớ của trang.
    }
  }
}

/** localStorage, dùng được cả khi dựng trang trên máy chủ. */
export const browserStorage: Storage = {
  getItem: (key) => (typeof window === "undefined" ? null : window.localStorage.getItem(key)),
  setItem: (key, value) => window.localStorage.setItem(key, value),
  removeItem: (key) => window.localStorage.removeItem(key),
};
