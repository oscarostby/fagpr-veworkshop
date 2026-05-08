import { cn } from "@/lib/utils";

const variants = {
  ny: "bg-brand-info/10 text-brand-info",
  "under arbeid": "bg-brand-warning/12 text-brand-warning",
  ferdig: "bg-brand-success/12 text-brand-success",
};

export function Badge({ status, className, children }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.18em]",
        variants[status?.toLowerCase()] ?? "bg-slate-100 text-slate-500",
        className,
      )}
    >
      {children}
    </span>
  );
}
