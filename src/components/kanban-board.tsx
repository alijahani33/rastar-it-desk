"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  GripVertical,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/components/app-provider";
import {
  CategoryBadge,
  PriorityBadge,
  SlaBadge,
} from "@/components/ticket-badges";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { getSlaInfo, toPersianDigits } from "@/lib/format";
import {
  CATEGORY_META,
  PRIORITY_META,
  STATUS_META,
  TICKET_STATUSES,
  type Ticket,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/types";
import { cn } from "@/lib/utils";

function KanbanCardContent({
  ticket,
  isOverlay = false,
}: {
  ticket: Ticket;
  isOverlay?: boolean;
}) {
  const { getProfileById, specialists, assignTicket, updateTicketStatus } =
    useApp();
  const assignee = getProfileById(ticket.assignedTo);
  const currentIdx = TICKET_STATUSES.indexOf(ticket.status);

  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-card p-3.5 text-start transition-shadow",
        isOverlay
          ? "shadow-2xl ring-2 ring-primary/40 rotate-1"
          : "shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-primary/40 hover:shadow-md"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <GripVertical className="size-3.5 shrink-0 text-slate-300" />
          <Link
            href={`/tickets?id=${encodeURIComponent(ticket.id)}`}
            onPointerDown={(e) => e.stopPropagation()}
            className="text-[11px] font-bold text-primary hover:underline tabular-nums"
          >
            {ticket.ticketCode}
          </Link>
          {ticket.aiConfidence && (
            <span
              title="دسته‌بندی‌شده با هوش مصنوعی"
              className="inline-flex items-center text-blue-600"
            >
              <Sparkles className="size-3" />
            </span>
          )}
        </div>
        <PriorityBadge priority={ticket.priority} />
      </div>

      <Link
        href={`/tickets?id=${encodeURIComponent(ticket.id)}`}
        onPointerDown={(e) => e.stopPropagation()}
        className="mt-2 block text-[13px] font-semibold leading-snug text-foreground hover:text-primary line-clamp-2"
      >
        {ticket.title}
      </Link>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <CategoryBadge category={ticket.category} />
        <SlaBadge
          slaDueAt={ticket.slaDueAt}
          status={ticket.status}
          resolvedAt={ticket.resolvedAt}
        />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/70 pt-2.5">
        <div
          className="flex items-center gap-1.5 min-w-0 flex-1"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {assignee ? (
            <UserAvatar
              name={assignee.fullName}
              color={assignee.avatarColor}
              size="xs"
            />
          ) : (
            <span className="size-6 rounded-full border border-dashed border-slate-300 bg-slate-50" />
          )}
          <select
            aria-label="تغییر کارشناس"
            value={ticket.assignedTo ?? ""}
            onChange={(e) => assignTicket(ticket.id, e.target.value || null)}
            className="h-6 max-w-[130px] truncate rounded bg-transparent text-[11px] font-medium text-muted-foreground hover:text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="">ارجاع‌نشده</option>
            {specialists.map((sp) => (
              <option key={sp.id} value={sp.id}>
                {sp.fullName}
              </option>
            ))}
          </select>
        </div>

        {/* Accessible one-click stage movers (great for mobile & keyboard!) */}
        {!isOverlay && (
          <div
            className="flex items-center gap-1 shrink-0"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {currentIdx > 0 && (
              <button
                type="button"
                title={`انتقال به ${STATUS_META[TICKET_STATUSES[currentIdx - 1]].shortLabel}`}
                onClick={() =>
                  updateTicketStatus(ticket.id, TICKET_STATUSES[currentIdx - 1])
                }
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <ArrowRight className="size-3.5" />
              </button>
            )}
            {currentIdx < TICKET_STATUSES.length - 1 && (
              <button
                type="button"
                title={`انتقال به ${STATUS_META[TICKET_STATUSES[currentIdx + 1]].shortLabel}`}
                onClick={() =>
                  updateTicketStatus(ticket.id, TICKET_STATUSES[currentIdx + 1])
                }
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-primary"
              >
                <ArrowLeft className="size-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function DraggableTicketCard({ ticket }: { ticket: Ticket }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: ticket.id,
      data: { status: ticket.status },
    });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        "touch-none cursor-grab active:cursor-grabbing",
        isDragging && "opacity-35"
      )}
    >
      <KanbanCardContent ticket={ticket} />
    </div>
  );
}

function KanbanColumn({
  status,
  tickets,
}: {
  status: TicketStatus;
  tickets: Ticket[];
}) {
  const meta = STATUS_META[status];
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex min-h-[520px] flex-col rounded-xl border bg-muted/45 transition-colors",
        isOver
          ? "border-primary bg-primary/5 ring-2 ring-primary/20"
          : "border-border"
      )}
    >
      <div className="flex items-center justify-between border-b border-border/80 bg-card/80 px-3.5 py-3 rounded-t-xl">
        <div className="flex items-center gap-2 min-w-0">
          <span className={cn("h-4 w-1 rounded-full", meta.columnAccent)} />
          <h2 className="truncate text-xs font-bold text-foreground">
            {meta.shortLabel}
          </h2>
        </div>
        <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-bold tabular-nums text-foreground">
          {toPersianDigits(tickets.length)}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-2.5">
        {tickets.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-border/80 p-6 text-center text-xs text-muted-foreground">
            تیکتی در این مرحله نیست
            <span className="mt-1 text-[11px] text-muted-foreground/80">
              کارت را به اینجا بکشید و رها کنید
            </span>
          </div>
        ) : (
          tickets.map((ticket) => (
            <DraggableTicketCard key={ticket.id} ticket={ticket} />
          ))
        )}
      </div>
    </div>
  );
}

export function KanbanBoard() {
  const searchParams = useSearchParams();
  const { tickets, specialists, updateTicketStatus } = useApp();

  const [rawSearch, setRawSearch] = useState("");
  const [search, setSearch] = useState("");
  const [agentFilter, setAgentFilter] = useState(
    searchParams.get("agent") ?? "all"
  );
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [onlyBreached, setOnlyBreached] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  // Debounced search (250ms)
  useEffect(() => {
    const t = setTimeout(() => setSearch(rawSearch.trim().toLowerCase()), 250);
    return () => clearTimeout(t);
  }, [rawSearch]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const filteredTickets = useMemo(() => {
    return tickets
      .filter((t) => {
        if (agentFilter !== "all" && t.assignedTo !== agentFilter) return false;
        if (categoryFilter !== "all" && t.category !== categoryFilter)
          return false;
        if (priorityFilter !== "all" && t.priority !== priorityFilter)
          return false;
        if (onlyBreached) {
          const sla = getSlaInfo(t.slaDueAt, t.status, t.resolvedAt);
          if (sla.state !== "breached") return false;
        }
        if (search) {
          const hay =
            `${t.ticketCode} ${t.title} ${t.description} ${t.creatorName}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          PRIORITY_META[b.priority].order - PRIORITY_META[a.priority].order ||
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
  }, [tickets, agentFilter, categoryFilter, priorityFilter, onlyBreached, search]);

  const grouped = useMemo(() => {
    const map: Record<TicketStatus, Ticket[]> = {
      new: [],
      in_progress: [],
      waiting_user: [],
      resolved: [],
    };
    for (const t of filteredTickets) {
      map[t.status].push(t);
    }
    return map;
  }, [filteredTickets]);

  const activeTicket = activeId
    ? tickets.find((t) => t.id === activeId) ?? null
    : null;

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;
    const ticketId = String(active.id);
    const overId = String(over.id) as TicketStatus;
    if (TICKET_STATUSES.includes(overId)) {
      updateTicketStatus(ticketId, overId);
    }
  }

  const hasFilters =
    agentFilter !== "all" ||
    categoryFilter !== "all" ||
    priorityFilter !== "all" ||
    onlyBreached ||
    rawSearch.trim().length > 0;

  function clearFilters() {
    setRawSearch("");
    setSearch("");
    setAgentFilter("all");
    setCategoryFilter("all");
    setPriorityFilter("all");
    setOnlyBreached(false);
  }

  return (
    <div className="space-y-4">
      {/* Compact Industrial Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-border bg-card p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 start-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="جستجو بر اساس کد، عنوان یا نام کاربر..."
            value={rawSearch}
            onChange={(e) => setRawSearch(e.target.value)}
            className="h-8 ps-8 text-xs"
          />
        </div>

        <Select
          value={agentFilter}
          onChange={(e) => setAgentFilter(e.target.value)}
          wrapperClassName="w-[155px]"
          className="h-8 text-xs"
          aria-label="فیلتر کارشناس"
        >
          <option value="all">همه کارشناسان</option>
          {specialists.map((s) => (
            <option key={s.id} value={s.id}>
              {s.fullName}
            </option>
          ))}
        </Select>

        <Select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          wrapperClassName="w-[140px]"
          className="h-8 text-xs"
          aria-label="فیلتر دسته‌بندی"
        >
          <option value="all">همه دسته‌ها</option>
          {(Object.keys(CATEGORY_META) as TicketCategory[]).map((c) => (
            <option key={c} value={c}>
              {CATEGORY_META[c].shortLabel}
            </option>
          ))}
        </Select>

        <Select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          wrapperClassName="w-[130px]"
          className="h-8 text-xs"
          aria-label="فیلتر اولویت"
        >
          <option value="all">همه اولویت‌ها</option>
          {(Object.keys(PRIORITY_META) as TicketPriority[]).map((p) => (
            <option key={p} value={p}>
              {PRIORITY_META[p].label}
            </option>
          ))}
        </Select>

        <Button
          type="button"
          size="sm"
          variant={onlyBreached ? "destructive" : "outline"}
          className="h-8 text-xs"
          onClick={() => setOnlyBreached((v) => !v)}
        >
          <AlertTriangle className="size-3.5" />
          فقط تأخیر SLA
        </Button>

        {hasFilters && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8 text-xs"
            onClick={clearFilters}
          >
            <RotateCcw className="size-3.5" />
            پاک کردن
          </Button>
        )}
      </div>

      {/* Kanban Columns */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-4">
          {TICKET_STATUSES.map((status) => (
            <KanbanColumn
              key={status}
              status={status}
              tickets={grouped[status]}
            />
          ))}
        </div>

        <DragOverlay>
          {activeTicket ? (
            <div className="w-[290px]">
              <KanbanCardContent ticket={activeTicket} isOverlay />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
