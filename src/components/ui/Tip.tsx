import { useState, type ReactNode } from "react";
import { Info } from "lucide-react";

/**
 * Tiny info-icon tooltip. Hover or click to reveal a short explanation.
 * Use this in place of long visible paragraphs.
 */
export function Tip({
  children,
  side = "left",
  width = 280,
  label = "More info",
}: {
  children: ReactNode;
  side?: "left" | "right";
  width?: number;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-block align-middle">
      <button
        type="button"
        aria-label={label}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center text-slate-400 hover:text-slate-700"
      >
        <Info size={12} />
      </button>
      {open && (
        <span
          className={[
            "absolute z-40 mt-1 rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] text-slate-700 leading-snug shadow-pop normal-case",
            side === "right" ? "right-0" : "left-0",
          ].join(" ")}
          style={{ width, top: "100%" }}
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
        >
          {children}
        </span>
      )}
    </span>
  );
}
