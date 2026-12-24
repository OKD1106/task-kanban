import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function BoardLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <Alert variant="destructive">
        <AlertDescription>タスクを読み込めませんでした</AlertDescription>
      </Alert>
      <Button variant="outline" onClick={onRetry}>
        再読み込み
      </Button>
    </div>
  );
}
