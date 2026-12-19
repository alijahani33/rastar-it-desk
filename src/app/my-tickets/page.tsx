"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Inbox, Plus } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatRelativeTimeFa, toPersianDigits } from "@/lib/format";
import { STATUS_META, type TicketStatus } from "@/lib/types";

export default function MyTicketsPage() {
  const {
    tickets,
    currentUser,
    isStaff,
    getProfileById,
    setNewTicketModalOpen,
  } = useApp();
  const [filter, setFilter] = useState<"all" | TicketStatus>("all");

  // Users see their own tickets; staff also see tickets assigned to them or created by them
  const scopedTickets = useMemo(() => {
    return tickets
      .filter((t) =>
        isStaff
          ? t.createdBy === currentUser.id || t.assignedTo === currentUser.id
          : t.createdBy === currentUser.id
      )
      .filter((t) => (filter === "all" ? true : t.status === filter))
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
  }, [tickets, currentUser.id, isStaff, filter]);

  const counts = useMemo(() => {
    const base = tickets.filter((t) =>
      isStaff
        ? t.createdBy === currentUser.id || t.assignedTo === currentUser.id
        : t.createdBy === currentUser.id
    );
    return {
      all: base.length,
      new: base.filter((t) => t.status === "new").length,
      in_progress: base.filter((t) => t.status === "in_progress").length,
      waiting_user: base.filter((t) => t.status === "waiting_user").length,
      resolved: base.filter((t) => t.status === "resolved").length,
    };
  }, [tickets, currentUser.id, isStaff]);

  return (
    <AppShell
      title={isStaff ? "تیکت‌های من و ارجاع‌شده" : "تیکت‌های من"}
      description={
        isStaff
          ? `درخواست‌های ثبت‌شده توسط ${currentUser.fullName} یا تخصیص‌یافته به شما`
          : `پیگیری لحظه‌ای مرحله به مرحله درخواست‌های ثبت‌شده توسط ${currentUser.fullName}`
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            value={filter}
            onValueChange={(v) => setFilter(v as "all" | TicketStatus)}
          >
            <TabsList className="flex-wrap h-auto">
              <TabsTrigger value="all">
                همه ({toPersianDigits(counts.all)})
              </TabsTrigger>
              <TabsTrigger value="new">
                {STATUS_META.new.shortLabel} ({toPersianDigits(counts.new)})
              </TabsTrigger>
              <TabsTrigger value="in_progress">
                {STATUS_META.in_progress.shortLabel} (
                {toPersianDigits(counts.in_progress)})
              </TabsTrigger>
              <TabsTrigger value="waiting_user">
                {STATUS_META.waiting_user.shortLabel} (
                {toPersianDigits(counts.waiting_user)})
              </TabsTrigger>
              <TabsTrigger value="resolved">
                {STATUS_META.resolved.shortLabel} (
                {toPersianDigits(counts.resolved)})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <Button size="sm" onClick={() => setNewTicketModalOpen(true)}>
            <Plus className="size-4" />
            ثبت درخواست جدید
          </Button>
        </div>

        {scopedTickets.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center p-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Inbox className="size-6" />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-foreground">
                تیکتی در این بخش وجود ندارد
              </h3>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                اگر با مشکلی در شبکه، سخت‌افزار، نرم‌افزار یا حساب کاربری مواجه هستید، تیکت جدید ثبت کنید تا بلافاصله پیگیری شود.
              </p>
              <Button
                className="mt-4"
                size="sm"
                onClick={() => setNewTicketModalOpen(true)}
              >
                <Plus className="size-4" />
                ثبت اولین تیکت
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {scopedTickets.map((ticket) => {
              const assignee = getProfileById(ticket.assignedTo);
              return (
                <Card
                  key={ticket.id}
                  className="transition-all hover:border-primary/40 hover:shadow-md"
                >
                  <CardContent className="p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-primary tabular-nums">
                            {ticket.ticketCode}
                          </span>
                          <StatusBadge status={ticket.status} />
                          <PriorityBadge priority={ticket.priority} />
                        </div>
                        <Link
                          href={`/tickets?id=${encodeURIComponent(ticket.id)}`}
                          className="mt-2 block text-sm font-semibold text-foreground hover:text-primary line-clamp-1"
                        >
                          {ticket.title}
                        </Link>
                      </div>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {formatRelativeTimeFa(ticket.updatedAt)}
                      </span>
                    </div>

                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                      {ticket.description}
                    </p>

                    {/* Clear 4-stage visual stepper */}
                    <StageStepper status={ticket.status} compact />

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <CategoryBadge category={ticket.category} />
                        <SlaBadge
                          slaDueAt={ticket.slaDueAt}
                          status={ticket.status}
                          resolvedAt={ticket.resolvedAt}
                        />
                      </div>

                      <div className="flex items-center gap-3">
                        {assignee ? (
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <UserAvatar
                              name={assignee.fullName}
                              color={assignee.avatarColor}
                              size="xs"
                            />
                            <span className="truncate max-w-[110px]">
                              {assignee.fullName}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-muted-foreground">
                            در صف ارجاع
                          </span>
                        )}

                        <Link
                          href={`/tickets?id=${encodeURIComponent(ticket.id)}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                        >
                          جزئیات
                          <ArrowLeft className="size-3.5" />
                        </Link>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
