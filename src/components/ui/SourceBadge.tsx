import { useState } from "react";
import { FileText, Cog, Sparkles, AlertCircle, UserPlus } from "lucide-react";
import type { SourceLabel } from "../../types";

const styleMap: Record<
  SourceLabel,
  { tone: string; icon: typeof FileText; short: string }
> = {
  "Found in document": {
    tone: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: FileText,
    short: "Doc",
  },
  "System interpreted": {
    tone: "bg-sky-50 text-sky-700 border-sky-200",
    icon: Sparkles,
    short: "Interp",
  },
  "System default": {
    tone: "bg-slate-100 text-slate-600 border-slate-200",
    icon: Cog,
    short: "Default",
  },
  "Needs decision": {
    tone: "bg-amber-50 text-amber-800 border-amber-200",
    icon: AlertCircle,
    short: "Decide",
  },
  "Added by user": {
    tone: "bg-violet-50 text-violet-700 border-violet-200",
    icon: UserPlus,
    short: "User",
  },
};

interface Props {
  source: SourceLabel;
  evidence?: string;
  compact?: boolean;
}

export function SourceBadge({ source, evidence, compact = false }: Props) {
  const [open, setOpen] = useState(false);
  const meta = styleMap[source];
  const Icon = meta.icon;
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onClick={() => setOpen((v) => !v)}
        className={[
          "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-medium",
          meta.tone,
        ].join(" ")}
        title={source}
      >
        <Icon size={11} />
        {!compact && <span>{source}</span>}
        {compact && <span>{meta.short}</span>}
      </button>
      {open && (
        <span className="absolute z-30 left-0 top-full mt-1 w-72 rounded-md border border-slate-200 bg-white p-3 text-[12px] text-slate-700 shadow-pop">
          <div className="font-semibold text-slate-800 mb-1">{source}</div>
          <div className="text-slate-600 leading-snug">
            {evidence ?? sourceFallback(source)}
          </div>
        </span>
      )}
    </span>
  );
}

function sourceFallback(s: SourceLabel) {
  switch (s) {
    case "Found in document":
      return "Extracted directly from an attached document. Click View Evidence on the row for the excerpt.";
    case "System interpreted":
      return "Inferred by the system from related fields, conventions, or extracted context.";
    case "System default":
      return "Populated from a system-wide default. Override it on the row if your contract specifies otherwise.";
    case "Needs decision":
      return "The system could not determine a value. A user must confirm before the contract can be published.";
    case "Added by user":
      return "Manually entered or confirmed by a user. Audit trail records who and when.";
  }
}
