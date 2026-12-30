"use client";

import { useActionState } from "react";
import { saveGoalAction, skipGoalAction, type GoalFormState } from "@/app/(learner)/goal/actions";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";

type GoalFormProps = { initial: Omit<GoalFormState, "errors">; score: { min: number; max: number; step: number }; today: string };

export function GoalForm({ initial, score, today }: GoalFormProps) {
  const [state, action, pending] = useActionState(saveGoalAction, { ...initial, errors: {} });
  return (
    <form action={action} noValidate className="grid max-w-sm gap-5">
      <TextField
        label="Điểm mục tiêu"
        hint={`Từ ${score.min} đến ${score.max}. Có thể bỏ trống`}
        name="targetScore"
        type="number"
        inputMode="numeric"
        min={score.min}
        max={score.max}
        step={score.step}
        defaultValue={state.targetScore}
        error={state.errors.targetScore}
      />
      <TextField
        label="Ngày thi"
        hint="Có thể bỏ trống"
        name="examDate"
        type="date"
        min={today}
        defaultValue={state.examDate}
        error={state.errors.examDate}
      />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending}>
          Lưu mục tiêu
        </Button>
        <Button type="submit" variant="secondary" formAction={skipGoalAction} disabled={pending}>
          Bỏ qua mục tiêu
        </Button>
      </div>
    </form>
  );
}
