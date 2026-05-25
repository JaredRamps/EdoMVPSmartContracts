import type { ReactNode } from "react";

type Tone =
  | "slate"
  | "brand"
  | "green"
  | "amber"
  | "red"
  | "violet"
  | "sky"
  | "rose"
  | "neutral";

const toneClass: Record<Tone, string> = {
  slate: "bg-slate-100 text-slate-700 border border-slate-200",
  brand: "bg-brand-100 text-brand-800 border border-brand-200",
  green: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  amber: "bg-amber-50 text-amber-800 border border-amber-200",
  red: "bg-red-50 text-red-700 border border-red-200",
  violet: "bg-violet-50 text-violet-700 border border-violet-200",
  sky: "bg-sky-50 text-sky-700 border border-sky-200",
  rose: "bg-rose-50 text-rose-700 border border-rose-200",
  neutral: "bg-white text-slate-600 border border-slate-300",
};

interface Props {
  tone?: Tone;
  children: ReactNode;
  className?: string;
  title?: string;
  onClick?: () => void;
}

export function Badge({ tone = "slate", children, className = "", title, onClick }: Props) {
  return (
    <span
      title={title}
      onClick={onClick}
      className={[
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        toneClass[tone],
        onClick ? "cursor-pointer hover:brightness-95" : "",
        className,
      ].join(" ")}
    >
      {children}
    </span>
  );
}
