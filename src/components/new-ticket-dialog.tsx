"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Loader2,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useApp } from "@/components/app-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { runLocalTriage } from "@/lib/ai-triage";
import { toPersianDigits } from "@/lib/format";
import {
  CATEGORY_META,
  DEPARTMENTS,
  PRIORITY_META,
  type AITriageResult,
  type TicketCategory,
  type TicketPriority,
} from "@/lib/types";

export function NewTicketDialog() {
  const router = useRouter();
  const {
    newTicketModalOpen,
    setNewTicketModalOpen,
    currentUser,
    profiles,
    tickets,
    specialists,
    createTicket,
    isStaff,
  } = useApp();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<TicketCategory>("software");
  const [priority, setPriority] = useState<TicketPriority>("medium");
  const [department, setDepartment] = useState<string>(
    currentUser.department || DEPARTMENTS[0]
  );
  const [assignedTo, setAssignedTo] = useState<string>("");
  const [userTouchedFields, setUserTouchedFields] = useState(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AITriageResult | null>(null);
  const [error, setError] = useState("");

  // Reset form when dialog opens
  useEffect(() => {
    if (newTicketModalOpen) {
      setDepartment(currentUser.department || DEPARTMENTS[0]);
      setError("");
    }
  }, [newTicketModalOpen, currentUser.department]);

  // Debounced AI Triage with AbortController (zero request storms!)
  useEffect(() => {
    if (!newTicketModalOpen) return;
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    if (trimmedTitle.length < 6 && trimmedDesc.length < 10) {
      setAiResult(null);
      setAiLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setAiLoading(true);
      try {
        let data: AITriageResult;
        if (process.env.NEXT_PUBLIC_STATIC_EXPORT === "true") {
          data = runLocalTriage(trimmedTitle, trimmedDesc, profiles, tickets);
        } else {
          const res = await fetch("/api/ai/triage", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              title: trimmedTitle,
              description: trimmedDesc,
              profiles,
              tickets,
            }),
          });
          if (!res.ok) {
            data = runLocalTriage(trimmedTitle, trimmedDesc, profiles, tickets);
          } else {
            data = (await res.json()) as AITriageResult;
          }
        }
        setAiResult(data);
        if (!userTouchedFields) {
          setCategory(data.category);
          setPriority(data.priority);
          if (data.suggestedAgentId) {
            setAssignedTo(data.suggestedAgentId);
          }
        }
      } catch (err) {
        if ((err as { name?: string }).name !== "AbortError") {
          const fallback = runLocalTriage(trimmedTitle, trimmedDesc, profiles, tickets);
          setAiResult(fallback);
        }
      } finally {
        setAiLoading(false);
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [title, description, newTicketModalOpen, profiles, tickets, userTouchedFields]);

  function applyAiSuggestions() {
    if (!aiResult) return;
    setCategory(aiResult.category);
    setPriority(aiResult.priority);
    if (aiResult.suggestedAgentId) {
      setAssignedTo(aiResult.suggestedAgentId);
    }
    setUserTouchedFields(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim().length < 5) {
      setError("عنوان تیکت باید حداقل ۵ کاراکتر باشد.");
      return;
    }
    if (description.trim().length < 10) {
      setError("لطفاً توضیح بیشتری از مشکل خود وارد کنید (حداقل ۱۰ کاراکتر).");
      return;
    }

    const created = createTicket({
      title,
      description,
      category,
      priority,
      department,
      assignedTo: assignedTo || null,
      aiSuggestedCategory: aiResult?.category ?? null,
      aiSuggestedPriority: aiResult?.priority ?? null,
      aiConfidence: aiResult?.confidence ?? null,
      aiSummary: aiResult?.summary ?? null,
    });

    setTitle("");
    setDescription("");
    setAssignedTo("");
    setAiResult(null);
    setUserTouchedFields(false);
    setError("");
    setNewTicketModalOpen(false);
    router.push(`/tickets?id=${encodeURIComponent(created.id)}`);
  }

  return (
    <Dialog open={newTicketModalOpen} onOpenChange={setNewTicketModalOpen}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>ثبت تیکت جدید پشتیبانی</DialogTitle>
          <DialogDescription>
            مشکل یا درخواست خود را بنویسید؛ دستیار هوشمند به صورت خودکار دسته‌بندی، اولویت و مناسب‌ترین کارشناس را پیشنهاد می‌دهد.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ticket-title">عنوان کوتاه مشکل</Label>
            <Input
              id="ticket-title"
              placeholder="مثال: قطعی اینترنت طبقه سوم یا خطای ورود به اتوماسیون اداری"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ticket-desc">شرح کامل درخواست</Label>
            <Textarea
              id="ticket-desc"
              placeholder="چه اتفاقی افتاده، روی کدام سیستم یا اتاق رخ داده و از چه زمانی شروع شده است؟"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          {/* Live AI Triage Assistant Panel */}
          {(aiLoading || aiResult) && (
            <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-semibold text-blue-900">
                  {aiLoading ? (
                    <Loader2 className="size-3.5 animate-spin text-primary" />
                  ) : (
                    <Sparkles className="size-3.5 text-primary" />
                  )}
                  <span>
                    {aiLoading
                      ? "در حال تحلیل هوشمند تیکت..."
                      : "پیشنهاد هوشمند هوش مصنوعی"}
                  </span>
                  {aiResult && !aiLoading && (
                    <span className="rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 border border-blue-200 tabular-nums">
                      اطمینان {toPersianDigits(Math.round(aiResult.confidence * 100))}٪
                    </span>
                  )}
                </div>
                {aiResult && !aiLoading && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={applyAiSuggestions}
                    className="h-7 bg-white text-[11px] border-blue-200 text-blue-800 hover:bg-blue-100/60"
                  >
                    <Check className="size-3" />
                    اعمال پیشنهادها
                  </Button>
                )}
              </div>

              {aiResult && !aiLoading && (
                <div className="mt-2.5 space-y-2 text-blue-950/90">
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-md bg-white px-2 py-1 border border-blue-100">
                      دسته: <strong>{CATEGORY_META[aiResult.category].shortLabel}</strong>
                    </span>
                    <span className="rounded-md bg-white px-2 py-1 border border-blue-100">
                      اولویت: <strong>{PRIORITY_META[aiResult.priority].label}</strong>
                    </span>
                    <span className="rounded-md bg-white px-2 py-1 border border-blue-100 tabular-nums">
                      SLA هدف: <strong>{toPersianDigits(aiResult.estimatedHours)} ساعت</strong>
                    </span>
                    {aiResult.suggestedAgentName && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 border border-blue-100">
                        <UserCheck className="size-3 text-emerald-600" />
                        کارشناس پیشنهادی: <strong>{aiResult.suggestedAgentName}</strong>
                      </span>
                    )}
                  </div>

                  {aiResult.reasons.length > 0 && (
                    <p className="text-[11px] leading-relaxed text-blue-900/80">
                      {aiResult.reasons.join(" · ")}
                    </p>
                  )}

                  {aiResult.duplicateTicket && (
                    <div className="flex items-center justify-between gap-2 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-900">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <AlertTriangle className="size-3.5 shrink-0 text-amber-600" />
                        <span className="truncate">
                          احتمال تیکت مشابه ({toPersianDigits(aiResult.duplicateTicket.similarity)}٪):{" "}
                          <strong>{aiResult.duplicateTicket.ticketCode}</strong> —{" "}
                          {aiResult.duplicateTicket.title}
                        </span>
                      </div>
                      <Link
                        href={`/tickets?id=${encodeURIComponent(aiResult.duplicateTicket.id)}`}
                        onClick={() => setNewTicketModalOpen(false)}
                        className="shrink-0 inline-flex items-center gap-1 font-semibold text-amber-900 underline-offset-2 hover:underline"
                      >
                        مشاهده
                        <ArrowLeft className="size-3" />
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ticket-cat">دسته‌بندی</Label>
              <Select
                id="ticket-cat"
                value={category}
                onChange={(e) => {
                  setUserTouchedFields(true);
                  setCategory(e.target.value as TicketCategory);
                }}
              >
                {(Object.keys(CATEGORY_META) as TicketCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_META[cat].label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ticket-priority">اولویت و فوریت</Label>
              <Select
                id="ticket-priority"
                value={priority}
                onChange={(e) => {
                  setUserTouchedFields(true);
                  setPriority(e.target.value as TicketPriority);
                }}
              >
                {(Object.keys(PRIORITY_META) as TicketPriority[]).map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_META[p].label} (SLA:{" "}
                    {toPersianDigits(PRIORITY_META[p].slaHours)} ساعت)
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ticket-dept">واحد سازمانی</Label>
              <Select
                id="ticket-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ticket-agent">
                {isStaff ? "تخصیص به کارشناس" : "کارشناس پیشنهادی (اختیاری)"}
              </Label>
              <Select
                id="ticket-agent"
                value={assignedTo}
                onChange={(e) => {
                  setUserTouchedFields(true);
                  setAssignedTo(e.target.value);
                }}
              >
                <option value="">تخصیص خودکار توسط واحد IT</option>
                {specialists.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.fullName} — {agent.jobTitle ?? "کارشناس IT"}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {error && (
            <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setNewTicketModalOpen(false)}
            >
              انصراف
            </Button>
            <Button type="submit">
              ثبت نهایی تیکت
              <ArrowLeft className="size-4" />
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
