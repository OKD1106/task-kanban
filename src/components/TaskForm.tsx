"use client";

import { useId, useState, type FormEvent } from "react";
import { statusColors } from "@/components/statusColors";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  statuses,
  validateTaskInput,
  type TaskInput,
  type TaskStatus,
} from "@/lib/tasks/tasks";

const emptyInput: TaskInput = { title: "", description: "", status: "todo" };

type Props = {
  label: string;
  submitLabel: string;
  initialValue?: TaskInput;
  // 保存に失敗した場合は例外を投げる
  onSubmit: (input: TaskInput) => Promise<void>;
  failureMessage: string;
  onPendingChange: (pending: boolean) => void;
  onCancel: () => void;
};

export function TaskForm({
  label,
  submitLabel,
  initialValue = emptyInput,
  onSubmit,
  failureMessage,
  onPendingChange,
  onCancel,
}: Props) {
  const id = useId();
  const [input, setInput] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function changePending(next: boolean) {
    setPending(next);
    onPendingChange(next);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = {
      ...input,
      title: input.title.trim(),
      description: input.description.trim(),
    };
    const invalid = validateTaskInput(trimmed);
    setError(invalid);
    if (invalid) return;

    changePending(true);
    try {
      await onSubmit(trimmed);
    } catch {
      setError(failureMessage);
    } finally {
      changePending(false);
    }
  }

  return (
    <form aria-label={label} onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-title`}>タイトル</Label>
        <Input
          id={`${id}-title`}
          value={input.title}
          readOnly={pending}
          onChange={(e) => setInput({ ...input, title: e.target.value })}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-description`}>説明</Label>
        <Textarea
          id={`${id}-description`}
          className="max-h-60 min-h-24"
          value={input.description}
          readOnly={pending}
          onChange={(e) => setInput({ ...input, description: e.target.value })}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-status`}>ステータス</Label>
        <Select
          value={input.status}
          disabled={pending}
          onValueChange={(status) =>
            setInput({ ...input, status: status as TaskStatus })
          }
        >
          <SelectTrigger id={`${id}-status`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            {statuses.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${statusColors[value]}`}
                />
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={onCancel}
        >
          キャンセル
        </Button>
        <Button type="submit" disabled={pending}>
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
