import { KanbanBoard } from "@/components/KanbanBoard";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold">タスク管理カンバン</h1>
      <KanbanBoard />
    </main>
  );
}
