import { useState } from "react";
import { GitBranch, ChevronDown, Check, History } from "lucide-react";
import type { ContractVersion } from "../../types";
import { StatusPill } from "../ui/StatusPill";

interface Props {
  versions: ContractVersion[];
  currentId: string;
  onChange: (id: string) => void;
}

export function VersionSwitcher({ versions, currentId, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const current = versions.find((v) => v.id === currentId);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
      >
        <GitBranch size={14} className="text-slate-500" />
        <span className="font-medium text-slate-800">{current?.label}</span>
        <span className="text-slate-500">·</span>
        <span className="text-slate-600">{current?.meaning}</span>
        {current && <StatusPill status={current.status} />}
        <ChevronDown size={14} className="text-slate-400" />
      </button>
      {open && (
        <div className="absolute z-30 right-0 mt-1 w-[420px] rounded-lg border border-slate-200 bg-white shadow-pop">
          <div className="px-3 py-2 border-b border-slate-200 flex items-center gap-2 text-xs font-semibold text-slate-600">
            <History size={12} />
            Version history
          </div>
          <ul className="max-h-80 overflow-y-auto scroll-soft">
            {versions.map((v) => {
              const isCurrent = v.id === currentId;
              return (
                <li key={v.id}>
                  <button
                    onClick={() => {
                      onChange(v.id);
                      setOpen(false);
                    }}
                    className="w-full flex items-start gap-2 px-3 py-2.5 text-left hover:bg-slate-50 border-b border-slate-100 last:border-b-0"
                  >
                    <span className="w-4 mt-0.5">
                      {isCurrent ? (
                        <Check size={14} className="text-brand-700" />
                      ) : null}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-slate-800 text-sm">
                          {v.label}
                        </span>
                        <StatusPill status={v.status} />
                      </div>
                      <div className="text-[12px] text-slate-600 mt-0.5">{v.meaning}</div>
                      {(v.effectiveFrom || v.effectiveTo) && (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Effective {v.effectiveFrom ?? "—"}
                          {v.effectiveTo ? ` to ${v.effectiveTo}` : ""}
                        </div>
                      )}
                      {v.changeReason && (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {v.changeReason}
                        </div>
                      )}
                      {v.replacedByVersionId && (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Replaced by {versions.find((x) => x.id === v.replacedByVersionId)?.label}
                        </div>
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
