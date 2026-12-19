import {
  Clock,
  Cpu,
  KeyRound,
  Monitor,
  PhoneCall,
  ShieldAlert,
  Wifi,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getSlaInfo } from "@/lib/format";
import {
  CATEGORY_META,
  PRIORITY_META,
  STATUS_META,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/types";
import { cn } from "@/lib/utils";

export function CategoryIcon({
  category,
  className,
}: {
  category: TicketCategory;
  className?: string;
}) {
  const cls = cn("size-3.5 shrink-0", className);
  switch (category) {
    case "network":
      return <Wifi className={cls} />;
    case "hardware":
      return <Monitor className={cls} />;
    case "software":
      return <Cpu className={cls} />;
    case "access":
      return <KeyRound className={cls} />;
    case "security":
      return <ShieldAlert className={cls} />;
    case "communications":
      return <PhoneCall className={cls} />;
  }
}

export function StatusBadge({
  status,
  className,
}: {
  status: TicketStatus;
  className?: string;
}) {
  const meta = STATUS_META[status];
  return (
    <Badge className={cn(meta.badgeClass, "gap-1.5", className)}>
      <span className={cn("size-1.5 rounded-full", meta.dotClass)} />
      {meta.shortLabel}
    </Badge>
  );
}

export function PriorityBadge({
  priority,
  className,
}: {
  priority: TicketPriority;
  className?: string;
}) {
  const meta = PRIORITY_META[priority];
  return (
    <Badge className={cn(meta.badgeClass, className)}>
      <span className={cn("h-2.5 w-1 rounded-full", meta.barClass)} />
      {meta.label}
    </Badge>
  );
}

export function CategoryBadge({
  category,
  className,
}: {
  category: TicketCategory;
  className?: string;
}) {
  const meta = CATEGORY_META[category];
  return (
    <Badge
      variant="outline"
      className={cn(
        "border-border bg-muted/40 text-foreground/80 font-normal",
        className
      )}
    >
      <CategoryIcon category={category} className="size-3 text-muted-foreground" />
      {meta.shortLabel}
    </Badge>
  );
}

export function SlaBadge({
  slaDueAt,
  status,
  resolvedAt,
  className,
}: {
  slaDueAt: string;
  status: TicketStatus;
  resolvedAt?: string | null;
  className?: string;
}) {
  const sla = getSlaInfo(slaDueAt, status, resolvedAt);
  return (
    <Badge className={cn(sla.badgeClass, "tabular-nums font-medium", className)}>
      {sla.state === "met" ? (
        <CheckCircle2 className="size-3" />
      ) : sla.state === "breached" ? (
        <AlertTriangle className="size-3" />
      ) : (
        <Clock className="size-3" />
      )}
      {sla.label}
    </Badge>
  );
}
