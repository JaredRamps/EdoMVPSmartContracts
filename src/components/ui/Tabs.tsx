import type { ReactNode } from "react";

export interface TabDef {
  id: string;
  label: string;
  count?: number;
  icon?: ReactNode;
}

interface Props {
  tabs: TabDef[];
  active: string;
  onChange: (id: string) => void;
}

export function Tabs({ tabs, active, onChange }: Props) {
  return (
    <div className="border-b border-slate-200 bg-white sticky top-[57px] z-20">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 overflow-x-auto scroll-soft">
        <nav className="flex gap-1 min-w-max">
          {tabs.map((t) => {
            const isActive = t.id === active;
            return (
              <button
                key={t.id}
                onClick={() => onChange(t.id)}
                className={[
                  "relative py-3 px-3 text-sm font-medium whitespace-nowrap transition-colors",
                  "flex items-center gap-2",
                  isActive
                    ? "text-brand-700"
                    : "text-slate-500 hover:text-slate-800",
                ].join(" ")}
              >
                {t.icon}
                {t.label}
                {typeof t.count === "number" && (
                  <span
                    className={[
                      "ml-0.5 inline-flex items-center justify-center rounded-full text-[10px] font-semibold px-1.5 py-0.5 min-w-[18px]",
                      isActive
                        ? "bg-brand-100 text-brand-700"
                        : "bg-slate-100 text-slate-600",
                    ].join(" ")}
                  >
                    {t.count}
                  </span>
                )}
                {isActive && (
                  <span className="absolute left-2 right-2 -bottom-px h-0.5 bg-brand-600 rounded-full" />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
