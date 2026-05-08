import logoImage from "../../logo.png";

export function Logo({ className = "" }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <img
        src={logoImage}
        alt="BestillingPro logo"
        className="h-14 w-14 shrink-0 rounded-2xl object-contain"
      />
      <div>
        <p className="text-xl font-extrabold uppercase tracking-[0.24em] text-brand-navy">
          BestillingPro
        </p>
      </div>
    </div>
  );
}
