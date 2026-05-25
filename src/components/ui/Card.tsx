import type { ReactNode } from "react";

interface Props {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  noPadding?: boolean;
}

export function Card({
  title,
  description,
  actions,
  children,
  className = "",
  noPadding = false,
}: Props) {
  return (
    <section className={`panel ${className}`}>
      {(title || actions || description) && (
        <header className="flex items-start justify-between gap-3 px-4 sm:px-5 py-3 border-b border-slate-200">
          <div className="min-w-0">
            {title && (
              <h3 className="text-[15px] font-semibold text-slate-800 truncate">
                {title}
              </h3>
            )}
            {description && (
              <p className="text-xs text-slate-500 mt-0.5">{description}</p>
            )}
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </header>
      )}
      <div className={noPadding ? "" : "p-4 sm:p-5"}>{children}</div>
    </section>
  );
}
