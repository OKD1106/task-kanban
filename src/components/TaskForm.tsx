"use client";

import { useState, type FormEvent } from "react";
import {
  statuses,
  validateTaskInput,
  type TaskInput,
  type TaskStatus,
} from "@/lib/tasks/tasks";

const emptyInput: TaskInput = { title: "", description: "", status: "todo" };

const fieldClass =
  "w-full rounded border border-foreground/20 bg-background px-3 py-2 text-sm";

type Props = {
  label: string;
  submitLabel: string;
  initialValue?: TaskInput;
  disabled?: boolean;
  // 保存に失敗した場合は例外を投げる
  onSubmit: (input: TaskInput) => Promise<void>;
  failureMessage: string;
  onCancel?: () => void;
};

export function TaskForm({
  label,
  submitLabel,
  initialValue = emptyInput,
  disabled = false,
  onSubmit,
  failureMessage,
  onCancel,
}: Props) {
  const [input, setInput] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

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

    setPending(true);
    try {
      await onSubmit(trimmed);
      setInput(initialValue);
    } catch {
      setError(failureMessage);
    } finally {
      setPending(false);
    }
  }

  return (
    <form aria-label={label} onSubmit={handleSubmit} className="flex flex-col gap-2">
      <label className="text-sm font-medium">
        タイトル
        <input
          className={fieldClass}
          value={input.title}
          readOnly={pending}
          onChange={(e) => setInput({ ...input, title: e.target.value })}
        />
      </label>
      <label className="text-sm font-medium">
        説明
        <textarea
          className={fieldClass}
          rows={3}
          value={input.description}
          readOnly={pending}
          onChange={(e) => setInput({ ...input, description: e.target.value })}
        />
      </label>
      <label className="text-sm font-medium">
        ステータス
        <select
          className={fieldClass}
          value={input.status}
          disabled={pending}
          onChange={(e) =>
            setInput({ ...input, status: e.target.value as TaskStatus })
          }
        >
          {statuses.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={disabled || pending}
          className="rounded bg-foreground px-4 py-2 text-sm text-background disabled:opacity-50"
        >
          {submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            disabled={pending}
            onClick={onCancel}
            className="rounded border border-foreground/20 px-4 py-2 text-sm disabled:opacity-50"
          >
            キャンセル
          </button>
        )}
      </div>
    </form>
  );
}
