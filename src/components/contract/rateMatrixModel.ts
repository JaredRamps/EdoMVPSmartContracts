import type {
  ContractRecord,
  JobVariantDimension,
  RateRow,
  SchedulePattern,
  ServiceLine,
} from "../../types";

export interface ExpectedRow {
  serviceLineId: string;
  chips: { dimensionId: string; optionId: string }[];
  scheduleId?: string;
  /** Stable key for React + matching */
  key: string;
}

export interface MatrixRow {
  expected: ExpectedRow;
  rate?: RateRow;
}

/**
 * Derive the expected matrix rows for a job role based on:
 *   - Its applied variant dimensions (cartesian product of options)
 *   - Its applicable schedules (if schedulesApply)
 *
 * If no variants and no schedules, returns a single flat expected row.
 */
export function expectedRowsForServiceLine(
  sl: ServiceLine,
  dimensions: JobVariantDimension[],
  schedules: SchedulePattern[]
): ExpectedRow[] {
  const appliedDims = sl.appliedVariantDimensions
    .map((id) => dimensions.find((d) => d.id === id))
    .filter((d): d is JobVariantDimension => Boolean(d));

  const optionLists = appliedDims.map((d) =>
    d.options.map((o) => ({ dimensionId: d.id, optionId: o.id }))
  );

  const variantCombos: { dimensionId: string; optionId: string }[][] =
    optionLists.length === 0 ? [[]] : cartesian(optionLists);

  const slSchedules = sl.schedulesApply
    ? schedules.filter((s) => s.serviceLineId === sl.id)
    : [];

  const scheduleRefs: (SchedulePattern | null)[] =
    slSchedules.length === 0 ? [null] : slSchedules;

  const out: ExpectedRow[] = [];
  for (const combo of variantCombos) {
    for (const schedule of scheduleRefs) {
      out.push({
        serviceLineId: sl.id,
        chips: combo,
        scheduleId: schedule?.id,
        key: rowKey(sl.id, combo, schedule?.id),
      });
    }
  }
  return out;
}

/** Build the full matrix view for a contract: expected rows merged with existing rate rows. */
export function buildMatrix(contract: ContractRecord, includeMissing: boolean): MatrixRow[] {
  const rateByKey = new Map<string, RateRow>();
  for (const r of contract.rateRows) {
    rateByKey.set(rowKey(r.serviceLineId, r.variantChips, r.scheduleId), r);
  }

  const out: MatrixRow[] = [];

  for (const sl of contract.serviceLines) {
    const expected = expectedRowsForServiceLine(
      sl,
      contract.jobVariantDimensions,
      contract.schedules
    );

    const seen = new Set<string>();
    for (const e of expected) {
      const rate = rateByKey.get(e.key);
      seen.add(e.key);
      if (rate || includeMissing) {
        out.push({ expected: e, rate });
      }
    }

    // Existing rate rows that don't match a derived combination (manual additions
    // outside the derived grid) — always include them so nothing gets hidden.
    for (const r of contract.rateRows.filter((r) => r.serviceLineId === sl.id)) {
      const key = rowKey(r.serviceLineId, r.variantChips, r.scheduleId);
      if (!seen.has(key)) {
        out.push({
          expected: {
            serviceLineId: sl.id,
            chips: r.variantChips.map((c) => ({
              dimensionId: c.dimensionId,
              optionId: String(c.optionId),
            })),
            scheduleId: r.scheduleId,
            key,
          },
          rate: r,
        });
      }
    }
  }

  // Service-lineless rate rows (rare, but keep them visible).
  for (const r of contract.rateRows) {
    if (!contract.serviceLines.find((s) => s.id === r.serviceLineId)) {
      out.push({
        expected: {
          serviceLineId: r.serviceLineId,
          chips: r.variantChips.map((c) => ({
            dimensionId: c.dimensionId,
            optionId: String(c.optionId),
          })),
          scheduleId: r.scheduleId,
          key: rowKey(r.serviceLineId, r.variantChips, r.scheduleId),
        },
        rate: r,
      });
    }
  }

  return out;
}

function rowKey(
  serviceLineId: string,
  chips: { dimensionId: string; optionId: string | "ALL" }[],
  scheduleId?: string
): string {
  const chipKey = [...chips]
    .map((c) => `${c.dimensionId}=${c.optionId}`)
    .sort()
    .join("|");
  return `${serviceLineId}::${chipKey}::${scheduleId ?? "_"}`;
}

function cartesian<T>(arrays: T[][]): T[][] {
  return arrays.reduce<T[][]>(
    (acc, arr) => acc.flatMap((combo) => arr.map((item) => [...combo, item])),
    [[]]
  );
}
