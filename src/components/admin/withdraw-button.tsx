"use client";

import { useState, useTransition } from "react";
import { withdrawAction } from "@/app/admin/content/[itemId]/actions";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

export function WithdrawButton({ itemId }: { itemId: string }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)} className="justify-self-start">
        Gỡ khỏi trang người học
      </Button>
      <Dialog
        open={open}
        title="Gỡ mục này?"
        onClose={() => setOpen(false)}
        actions={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Giữ lại
            </Button>
            <Button
              variant="danger"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  await withdrawAction(itemId);
                  setOpen(false);
                })
              }
            >
              Gỡ
            </Button>
          </>
        }
      >
        <p>
          Cả bài đọc và mọi câu trong mục sẽ không còn trong lượt mới. Kết quả người học đã làm vẫn giữ nguyên. Bạn có thể
          sửa rồi xuất bản lại.
        </p>
      </Dialog>
    </>
  );
}
