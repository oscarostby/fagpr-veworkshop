import { cn } from "@/lib/utils";

const variants = {
  default:
    "bg-brand-navy text-white hover:bg-[#112d60] shadow-glow",
  secondary:
    "bg-brand-orange text-white hover:bg-[#e86000]",
  outline:
    "border border-brand-line bg-white text-brand-navy hover:bg-slate-50",
  ghost:
    "text-brand-navy hover:bg-slate-100",
  destructive:
    "bg-brand-error text-white hover:bg-red-700",
};

const sizes = {
  default: "h-11 px-5 py-2",
  sm: "h-9 px-3 text-sm",
  lg: "h-12 px-6 text-base",
};

export function Button({
  className,
  variant = "default",
  size = "default",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center rounded-2xl font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50 disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
