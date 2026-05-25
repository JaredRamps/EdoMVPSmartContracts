import { useState, type ReactNode } from "react";

interface Props {
  trigger: ReactNode;
  children: ReactNode;
  side?: "right" | "left";
  width?: number;
}

export function Popover({ trigger, children, side = "left", width = 320 }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-block">
      <button
        type="button"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex"
      >
        {trigger}
      </button>
      {open && (
        <span
          className={[
            "absolute z-40 mt-1 rounded-lg border border-slate-200 bg-white p-3 text-[12px] text-slate-700 shadow-pop",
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
