import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { KanbanBoard } from "@/components/kanban-board";

export default function BoardPage() {
  return (
    <AppShell
      title="کانبان برد تیکت‌ها"
      description="مدیریت بصری مراحل کار — تیکت‌ها را بین ستون‌ها بکشید و رها کنید یا از دکمه‌های انتقال سریع استفاده نمایید"
    >
      <Suspense
        fallback={
          <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            در حال بارگذاری کانبان برد...
          </div>
        }
      >
        <KanbanBoard />
      </Suspense>
    </AppShell>
  );
}
