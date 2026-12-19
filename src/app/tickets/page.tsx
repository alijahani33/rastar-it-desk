"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Lock,
  MessageSquare,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useApp } from "@/components/app-provider";
import { StageStepper } from "@/components/stage-stepper";
import {
  CategoryBadge,
  PriorityBadge,
  SlaBadge,
  StatusBadge,
} from "@/components/ticket-badges";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { runLocalTriage } from "@/lib/ai-triage";
import { formatDateTimeFa, toPersianDigits } from "@/lib/format";
import {
  CATEGORY_META,
  PRIORITY_META,
  STATUS_META,
  TICKET_STATUSES,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/types";

function TicketDetailInner() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") ?? "";
  const {
    tickets,
    events,
    profiles,
    specialists,
    isStaff,
    getProfileById,
    updateTicketStatus,
    assignTicket,
    updateTicketPriority,
    updateTicketCategory,
    addTicketMessage,
  } = useApp();

  const [replyText, setReplyText] = useState("");
  const [messageMode, setMessageMode] = useState<"public" | "internal">("public");

  const ticket = tickets.find((t) => t.id === id);

  const ticketEvents = useMemo(() => {
    return events
      .filter((e) => e.ticketId === id && (isStaff || !e.isInternal))
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
  }, [events, id, isStaff]);

  const aiDraft = useMemo(() => {
    if (!ticket) return null;
    return runLocalTriage(ticket.title, ticket.description, profiles, tickets);
  }, [ticket, profiles, tickets]);

  if (!ticket) {
    return (
      <AppShell title="تیکت یافت نشد">
        <Card className="mx-auto max-w-lg text-center">
          <CardContent className="p-10 space-y-4">
            <p className="text-sm font-medium text-foreground">
              تیکت مورد نظر وجود ندارد یا حذف شده است.
            </p>
            <Button asChild variant="outline">
              <Link href="/board">
                <ArrowRight className="size-4" />
                بازگشت به کانبان برد
              </Link>
            </Button>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  const assignee = getProfileById(ticket.assignedTo);

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!replyText.trim()) return;
    addTicketMessage(ticket!.id, replyText, messageMode === "internal");
    setReplyText("");
  }

  return (
    <AppShell
      title={`${ticket.ticketCode} — جزئیات تیکت`}
      description={ticket.title}
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href={isStaff ? "/board" : "/my-tickets"}>
            <ArrowRight className="size-4" />
            {isStaff ? "بازگشت به کانبان" : "بازگشت به تیکت‌های من"}
          </Link>
        </Button>
      }
    >
      <div className="space-y-5">
        {/* Stage Progress Card */}
        <Card>
          <CardContent className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={ticket.status} />
                <PriorityBadge priority={ticket.priority} />
                <CategoryBadge category={ticket.category} />
                <SlaBadge
                  slaDueAt={ticket.slaDueAt}
                  status={ticket.status}
                  resolvedAt={ticket.resolvedAt}
                />
              </div>
              <span className="text-xs text-muted-foreground tabular-nums">
                ثبت‌شده در {formatDateTimeFa(ticket.createdAt)}
              </span>
            </div>

            <StageStepper status={ticket.status} />

            {isStaff && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                <span className="text-xs font-medium text-muted-foreground">
                  تغییر سریع مرحله:
                </span>
                {TICKET_STATUSES.map((st) => (
                  <Button
                    key={st}
                    size="sm"
                    variant={ticket.status === st ? "default" : "outline"}
                    className="h-7 text-xs"
                    onClick={() => updateTicketStatus(ticket.id, st)}
                  >
                    {STATUS_META[st].shortLabel}
                  </Button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          {/* Main Column */}
          <div className="space-y-5 xl:col-span-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base leading-snug">
                  {ticket.title}
                </CardTitle>
                <CardDescription>
                  ثبت‌شده توسط {ticket.creatorName} ({ticket.department})
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm leading-7 text-foreground/90">
                  {ticket.description}
                </p>
              </CardContent>
            </Card>

            {/* AI Insight Panel */}
            {aiDraft && (
              <Card className="border-blue-200 bg-blue-50/50">
                <CardContent className="p-4 flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-900">
                      <Sparkles className="size-3.5 text-primary" />
                      خلاصه و تحلیل هوشمند هوش مصنوعی
                      <Badge className="bg-white text-blue-700 border-blue-200 tabular-nums">
                        اطمینان{" "}
                        {toPersianDigits(
                          Math.round(
                            (ticket.aiConfidence ?? aiDraft.confidence) * 100
                          )
                        )}
                        ٪
                      </Badge>
                    </div>
                    <p className="text-xs leading-relaxed text-blue-950/90">
                      {ticket.aiSummary ?? aiDraft.summary}
                    </p>
                  </div>
                  {isStaff && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="shrink-0 bg-white border-blue-200 text-blue-800 hover:bg-blue-100/70 text-xs"
                      onClick={() => {
                        setMessageMode("public");
                        setReplyText(aiDraft.draftReply);
                      }}
                    >
                      درج پیش‌نویس پاسخ
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Activity & Messages */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="size-4 text-primary" />
                  گفتگو و تاریخچه رویدادها
                </CardTitle>
                <CardDescription>
                  تمام تغییرات مرحله، ارجاع‌ها و پیام‌های کاربر و کارشناس به ترتیب زمان
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {ticketEvents.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                    هنوز پیامی ثبت نشده است.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {ticketEvents.map((ev) => {
                      const isComment =
                        ev.eventType === "comment" ||
                        ev.eventType === "internal_note";
                      if (!isComment) {
                        return (
                          <div
                            key={ev.id}
                            className="flex items-center justify-between gap-2 rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground"
                          >
                            <span>
                              <strong className="text-foreground">
                                {ev.actorName}
                              </strong>
                              : {ev.body}
                            </span>
                            <span className="shrink-0 text-[10px] tabular-nums">
                              {formatDateTimeFa(ev.createdAt)}
                            </span>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={ev.id}
                          className={`rounded-lg border p-3.5 text-sm ${
                            ev.isInternal
                              ? "border-amber-200 bg-amber-50/70"
                              : ev.actorRole === "user"
                                ? "border-border bg-card"
                                : "border-blue-200 bg-blue-50/40"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-foreground">
                                {ev.actorName}
                              </span>
                              {ev.isInternal && (
                                <Badge className="bg-amber-100 text-amber-800 border-amber-200">
                                  <Lock className="size-3" />
                                  یادداشت داخلی تیم IT
                                </Badge>
                              )}
                            </div>
                            <span className="text-[11px] text-muted-foreground tabular-nums">
                              {formatDateTimeFa(ev.createdAt)}
                            </span>
                          </div>
                          <p className="whitespace-pre-wrap text-xs leading-6 text-foreground/90">
                            {ev.body}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <Separator />

                {/* Reply Composer */}
                <form onSubmit={handleSend} className="space-y-3">
                  {isStaff && (
                    <Tabs
                      value={messageMode}
                      onValueChange={(v) =>
                        setMessageMode(v as "public" | "internal")
                      }
                    >
                      <TabsList>
                        <TabsTrigger value="public">
                          <MessageSquare className="size-3.5" />
                          پاسخ قابل مشاهده برای کاربر
                        </TabsTrigger>
                        <TabsTrigger value="internal">
                          <Lock className="size-3.5" />
                          یادداشت داخلی کارشناسان
                        </TabsTrigger>
                      </TabsList>
                    </Tabs>
                  )}

                  <Textarea
                    placeholder={
                      messageMode === "internal"
                        ? "یادداشت فنی داخلی (فقط برای کارشناسان و مدیر IT قابل مشاهده است)..."
                        : "پاسخ یا توضیحات تکمیلی خود را بنویسید..."
                    }
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    rows={3}
                  />

                  <div className="flex justify-end">
                    <Button type="submit" disabled={!replyText.trim()}>
                      <Send className="size-4" />
                      {messageMode === "internal"
                        ? "ثبت یادداشت داخلی"
                        : "ارسال پاسخ"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Side Metadata Controls */}
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle>مشخصات و کنترل تیکت</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>وضعیت فعلی</Label>
                  {isStaff ? (
                    <Select
                      value={ticket.status}
                      onChange={(e) =>
                        updateTicketStatus(ticket.id, e.target.value as TicketStatus)
                      }
                    >
                      {TICKET_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {STATUS_META[st].label}
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <div className="pt-1">
                      <StatusBadge status={ticket.status} />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label>اولویت</Label>
                  {isStaff ? (
                    <Select
                      value={ticket.priority}
                      onChange={(e) =>
                        updateTicketPriority(
                          ticket.id,
                          e.target.value as TicketPriority
                        )
                      }
                    >
                      {(Object.keys(PRIORITY_META) as TicketPriority[]).map((p) => (
                        <option key={p} value={p}>
                          {PRIORITY_META[p].label}
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <div className="pt-1">
                      <PriorityBadge priority={ticket.priority} />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label>دسته‌بندی</Label>
                  {isStaff ? (
                    <Select
                      value={ticket.category}
                      onChange={(e) =>
                        updateTicketCategory(
                          ticket.id,
                          e.target.value as TicketCategory
                        )
                      }
                    >
                      {(Object.keys(CATEGORY_META) as TicketCategory[]).map((c) => (
                        <option key={c} value={c}>
                          {CATEGORY_META[c].label}
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <div className="pt-1">
                      <CategoryBadge category={ticket.category} />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label>کارشناس مسئول</Label>
                  {isStaff ? (
                    <Select
                      value={ticket.assignedTo ?? ""}
                      onChange={(e) =>
                        assignTicket(ticket.id, e.target.value || null)
                      }
                    >
                      <option value="">ارجاع‌نشده</option>
                      {specialists.map((sp) => (
                        <option key={sp.id} value={sp.id}>
                          {sp.fullName}
                        </option>
                      ))}
                    </Select>
                  ) : assignee ? (
                    <div className="flex items-center gap-2 pt-1">
                      <UserAvatar
                        name={assignee.fullName}
                        color={assignee.avatarColor}
                        isOnline={assignee.isOnline}
                        size="sm"
                      />
                      <span className="text-xs font-medium text-foreground">
                        {assignee.fullName}
                      </span>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground pt-1">
                      در انتظار تخصیص کارشناس
                    </p>
                  )}
                </div>

                <Separator />

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">ثبت‌کننده</span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                      <User className="size-3.5 text-muted-foreground" />
                      {ticket.creatorName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">ایمیل</span>
                    <span
                      className="text-foreground truncate max-w-[160px]"
                      dir="ltr"
                    >
                      {ticket.creatorEmail}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">واحد</span>
                    <span className="font-medium text-foreground">
                      {ticket.department}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">مهلت SLA</span>
                    <span className="font-medium text-foreground tabular-nums">
                      {formatDateTimeFa(ticket.slaDueAt)}
                    </span>
                  </div>
                  {ticket.resolvedAt && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">زمان حل</span>
                      <span className="font-medium text-emerald-700 tabular-nums">
                        {formatDateTimeFa(ticket.resolvedAt)}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default function TicketDetailPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="در حال بارگذاری...">
          <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            در حال دریافت اطلاعات تیکت...
          </div>
        </AppShell>
      }
    >
      <TicketDetailInner />
    </Suspense>
  );
}
