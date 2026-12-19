import { getInitialsFa } from "@/lib/format";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  name: string;
  color?: string;
  isOnline?: boolean;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  xs: "size-6 text-[10px]",
  sm: "size-7 text-[11px]",
  md: "size-9 text-xs",
  lg: "size-11 text-sm",
};

export function UserAvatar({
  name,
  color = "#1D4ED8",
  isOnline,
  size = "sm",
  className,
}: UserAvatarProps) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white ring-1 ring-white/20",
        SIZE_MAP[size],
        className
      )}
      style={{ backgroundColor: color }}
      title={name}
    >
      {getInitialsFa(name)}
      {typeof isOnline === "boolean" && (
        <span
          className={cn(
            "absolute -bottom-0.5 -start-0.5 size-2.5 rounded-full ring-2 ring-card",
            isOnline ? "bg-emerald-500" : "bg-zinc-400"
          )}
        />
      )}
    </span>
  );
}
