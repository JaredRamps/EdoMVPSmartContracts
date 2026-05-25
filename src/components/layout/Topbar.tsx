import { ChevronRight, Layers } from "lucide-react";

export interface Crumb {
  label: string;
  onClick?: () => void;
}

interface Props {
  crumbs: Crumb[];
}

export function Topbar({ crumbs }: Props) {
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-brand-700 text-white">
              <Layers size={16} />
            </span>
            <div className="leading-tight">
              <div className="text-[13px] font-semibold text-slate-800">EDO Contracts</div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                Customer Contract Management
              </div>
            </div>
          </div>
          <span className="hidden sm:block w-px h-6 bg-slate-200" />
          <nav className="hidden sm:flex items-center text-sm text-slate-500 min-w-0 overflow-hidden">
            {crumbs.map((c, i) => (
              <span key={i} className="flex items-center min-w-0">
                {i > 0 && <ChevronRight size={14} className="mx-1 text-slate-300 shrink-0" />}
                {c.onClick ? (
                  <button
                    onClick={c.onClick}
                    className="hover:text-brand-700 truncate"
                  >
                    {c.label}
                  </button>
                ) : (
                  <span className="text-slate-800 font-medium truncate">{c.label}</span>
                )}
              </span>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden md:inline-flex text-[11px] text-slate-400">
            Prototype build · mock data
          </span>
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-brand-100 text-brand-700 text-xs font-semibold">
            JD
          </span>
        </div>
      </div>
    </header>
  );
}
