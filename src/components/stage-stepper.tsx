import { Check } from "lucide-react";
import { STATUS_META, TICKET_STATUSES, type TicketStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

interface StageStepperProps {
  status: TicketStatus;
  compact?: boolean;
  className?: string;
}

export function StageStepper({
  status,
  compact = false,
  className,
}: StageStepperProps) {
  const currentStep = STATUS_META[status].stepIndex;

  if (compact) {
    return (
      <div className={cn("flex items-center gap-1.5", className)}>
        {TICKET_STATUSES.map((st, idx) => {
          const isCompleted = idx < currentStep || status === "resolved";
          const isActive = idx === currentStep && status !== "resolved";
          return (
            <div key={st} className="flex flex-1 flex-col gap-1">
              <div
                className={cn(
                  "h-1.5 w-full rounded-full transition-colors",
                  isCompleted
                    ? "bg-emerald-500"
                    : isActive
                      ? "bg-primary"
                      : "bg-slate-200"
                )}
              />
              <span
                className={cn(
                  "text-[10px] truncate",
                  isActive
                    ? "font-semibold text-primary"
                    : isCompleted
                      ? "text-emerald-700 font-medium"
                      : "text-muted-foreground"
                )}
              >
                {STATUS_META[st].shortLabel}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-2",
        className
      )}
    >
      {TICKET_STATUSES.map((st, idx) => {
        const meta = STATUS_META[st];
        const isCompleted = idx < currentStep || status === "resolved";
        const isActive = idx === currentStep && status !== "resolved";

        return (
          <div key={st} className="relative flex items-start gap-2.5">
            <div
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors",
                isCompleted
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : isActive
                    ? "border-primary bg-primary text-white ring-4 ring-primary/15"
                    : "border-border bg-muted text-muted-foreground"
              )}
            >
              {isCompleted ? (
                <Check className="size-3.5" />
              ) : (
                <span>{(idx + 1).toLocaleString("fa-IR")}</span>
              )}
            </div>
            <div className="min-w-0 pt-0.5">
              <div
                className={cn(
                  "text-xs font-semibold leading-tight",
                  isCompleted
                    ? "text-emerald-700"
                    : isActive
                      ? "text-primary"
                      : "text-muted-foreground"
                )}
              >
                {meta.shortLabel}
              </div>
              <p className="mt-0.5 text-[11px] text-muted-foreground leading-snug line-clamp-1">
                {meta.description}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
