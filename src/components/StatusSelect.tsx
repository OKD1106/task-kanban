import { statusColors } from "@/components/statusColors";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { statuses, type TaskStatus } from "@/lib/tasks/tasks";

type Props = {
  // Label と関連付けるための id
  id: string;
  value: TaskStatus;
  disabled?: boolean;
  onChange: (status: TaskStatus) => void;
};

export function StatusSelect({ id, value, disabled, onChange }: Props) {
  return (
    <Select
      value={value}
      disabled={disabled}
      onValueChange={(status) => onChange(status as TaskStatus)}
    >
      <SelectTrigger id={id} className="w-full">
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
  );
}
