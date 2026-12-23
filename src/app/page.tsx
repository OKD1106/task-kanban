import { KanbanBoard } from "@/components/KanbanBoard";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="mb-2 text-3xl font-bold tracking-tight">タスク管理カンバン</h1>
      <KanbanBoard />
    </main>
  );
}
