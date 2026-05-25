import { Badge } from "../ui/Badge";
import type {
  JobVariantDimension,
  RateRow,
  ServiceLine,
} from "../../types";

interface Props {
  chips: RateRow["variantChips"];
  dimensions: JobVariantDimension[];
  serviceLine?: ServiceLine;
}

export function VariantChips({ chips, dimensions, serviceLine }: Props) {
  // Variant applicability is driven by the job role's appliedVariantDimensions list.
  const applied = serviceLine
    ? serviceLine.appliedVariantDimensions.length
    : dimensions.length;

  if (chips.length === 0) {
    if (applied === 0) {
      return <span className="text-[11px] text-slate-400">—</span>;
    }
    return <Badge tone="slate">All variants</Badge>;
  }

  return (
    <div className="flex flex-wrap gap-1">
      {chips.map((chip, i) => {
        const dim = dimensions.find((d) => d.id === chip.dimensionId);
        if (!dim) return null;
        const opt =
          chip.optionId === "ALL"
            ? "All"
            : dim.options.find((o) => o.id === chip.optionId)?.label ?? "—";
        return (
          <Badge key={i} tone="brand">
            {dim.name}: {opt}
          </Badge>
        );
      })}
    </div>
  );
}
