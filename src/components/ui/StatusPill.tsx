import type { ContractStatus, Severity } from "../../types";

const statusToneMap: Record<ContractStatus, string> = {
  Draft: "bg-amber-50 text-amber-800 border-amber-200",
  Published: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Replaced: "bg-slate-100 text-slate-600 border-slate-200",
  Archived: "bg-slate-50 text-slate-500 border-slate-200",
};

const sevToneMap: Record<Severity, string> = {
  Blocker: "bg-red-50 text-red-700 border-red-200",
  Warning: "bg-amber-50 text-amber-800 border-amber-200",
  Info: "bg-sky-50 text-sky-700 border-sky-200",
};

export function StatusPill({ status }: { status: ContractStatus }) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
        statusToneMap[status],
      ].join(" ")}
    >
      <span className="inline-block w-1.5 h-1.5 rounded-full bg-current opacity-70" />
      {status}
    </span>
  );
}

export function SeverityPill({ severity }: { severity: Severity }) {
  return (
    <span
      className={[
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold",
        sevToneMap[severity],
      ].join(" ")}
    >
      {severity}
    </span>
  );
}
