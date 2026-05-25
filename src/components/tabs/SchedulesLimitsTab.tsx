import { useState } from "react";
import { Plus, CalendarDays, Gauge, Pencil, Trash2 } from "lucide-react";
import type {
  ContractRecord,
  ContractLimit,
  LimitAttachTarget,
  SchedulePattern,
  SourceLabel,
} from "../../types";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { SourceBadge } from "../ui/SourceBadge";
import { Modal } from "../ui/Modal";
import { Tip } from "../ui/Tip";

const SOURCE_LABELS: SourceLabel[] = [
  "Found in document",
  "System interpreted",
  "System default",
  "Needs decision",
  "Added by user",
];

const LIMIT_TARGETS: LimitAttachTarget[] = [
  "Job role",
  "Time/day set",
  "Work condition",
  "Schedule",
  "Contract-wide rule",
];

interface Props {
  contract: ContractRecord;
  onUpdate: (next: ContractRecord) => void;
  readOnly?: boolean;
}

export function SchedulesLimitsTab({ contract, onUpdate, readOnly }: Props) {
  const [schedEditor, setSchedEditor] = useState<SchedulePattern | null>(null);
  const [limitEditor, setLimitEditor] = useState<ContractLimit | null>(null);

  // -------------------- schedules --------------------
  const startAddSchedule = () => {
    const sl = contract.serviceLines.find((s) => s.schedulesApply) ?? contract.serviceLines[0];
    setSchedEditor({
      id: `sched-${Date.now()}`,
      serviceLineId: sl?.id ?? "",
      timeDaySet: "Weekdays",
      scheduleName: "",
      expectedHours: 8,
      start: "08:00",
      end: "17:00",
      source: "Added by user",
    });
  };

  const saveSchedule = () => {
    if (!schedEditor || !schedEditor.scheduleName.trim()) return;
    const exists = contract.schedules.some((s) => s.id === schedEditor.id);
    const next = exists
      ? contract.schedules.map((s) => (s.id === schedEditor.id ? schedEditor : s))
      : [...contract.schedules, schedEditor];
    onUpdate({ ...contract, schedules: next });
    setSchedEditor(null);
  };

  const deleteSchedule = (s: SchedulePattern) => {
    // also strip scheduleId from rate rows that reference it
    const cleanedRows = contract.rateRows.map((r) =>
      r.scheduleId === s.id ? { ...r, scheduleId: undefined } : r
    );
    onUpdate({
      ...contract,
      schedules: contract.schedules.filter((x) => x.id !== s.id),
      rateRows: cleanedRows,
    });
  };

  // -------------------- limits --------------------
  const startAddLimit = () => {
    setLimitEditor({
      id: `lim-${Date.now()}`,
      appliesTo: contract.serviceLines[0]?.name ?? "Contract-wide",
      attachTarget: "Job role",
      period: "Per week",
      maxQuantity: 40,
      unit: "Hours",
      ifExceeded: "Held — block invoicing pending approval",
      overrideAllowed: false,
      evidenceRequired: "Customer email approval",
      source: "Added by user",
    });
  };

  const saveLimit = () => {
    if (!limitEditor || !limitEditor.appliesTo.trim()) return;
    const exists = contract.limits.some((l) => l.id === limitEditor.id);
    const next = exists
      ? contract.limits.map((l) => (l.id === limitEditor.id ? limitEditor : l))
      : [...contract.limits, limitEditor];
    onUpdate({ ...contract, limits: next });
    setLimitEditor(null);
  };

  const deleteLimit = (l: ContractLimit) => {
    onUpdate({ ...contract, limits: contract.limits.filter((x) => x.id !== l.id) });
  };

  return (
    <div className="space-y-5">
      <Card
        title={
          <span className="inline-flex items-center gap-2">
            <CalendarDays size={16} className="text-brand-700" />
            Schedules
            <Tip>
              Schedules define expected work windows. They do not automatically
              become Standard Hours.
            </Tip>
          </span>
        }
        description="Expected work windows per job role."
        actions={
          <Button
            size="sm"
            variant="primary"
            leftIcon={<Plus size={12} />}
            onClick={startAddSchedule}
            disabled={readOnly}
          >
            Add schedule
          </Button>
        }
        noPadding
      >
        {contract.schedules.length === 0 ? (
          <Empty text="No schedules defined." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr>
                  <th className="table-th">Job role</th>
                  <th className="table-th">Time/day set</th>
                  <th className="table-th">Schedule</th>
                  <th className="table-th">Expected hours</th>
                  <th className="table-th">Start</th>
                  <th className="table-th">End</th>
                  <th className="table-th">Source</th>
                  <th className="table-th"></th>
                </tr>
              </thead>
              <tbody>
                {contract.schedules.map((s) => {
                  const sl = contract.serviceLines.find((x) => x.id === s.serviceLineId);
                  return (
                    <tr key={s.id} className="row-hover">
                      <td className="table-td font-medium text-slate-800">{sl?.name ?? "—"}</td>
                      <td className="table-td">{s.timeDaySet}</td>
                      <td className="table-td">
                        <Badge tone="sky">{s.scheduleName}</Badge>
                      </td>
                      <td className="table-td font-mono">{s.expectedHours}</td>
                      <td className="table-td font-mono">{s.start}</td>
                      <td className="table-td font-mono">{s.end}</td>
                      <td className="table-td">
                        <SourceBadge source={s.source} />
                      </td>
                      <td className="table-td text-right">
                        {!readOnly && (
                          <div className="inline-flex items-center gap-1">
                            <IconBtn title="Edit" onClick={() => setSchedEditor({ ...s })}>
                              <Pencil size={12} />
                            </IconBtn>
                            <IconBtn title="Delete" onClick={() => deleteSchedule(s)}>
                              <Trash2 size={12} />
                            </IconBtn>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card
        title={
          <span className="inline-flex items-center gap-2">
            <Gauge size={16} className="text-rose-600" />
            Limits
            <Tip>
              Limits cap billable / time quantities. They are separate from
              Standard Hours thresholds.
            </Tip>
          </span>
        }
        description="Caps with explicit if-exceeded behavior."
        actions={
          <Button
            size="sm"
            variant="primary"
            leftIcon={<Plus size={12} />}
            onClick={startAddLimit}
            disabled={readOnly}
          >
            Add limit
          </Button>
        }
        noPadding
      >
        {contract.limits.length === 0 ? (
          <Empty text="No limits defined." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr>
                  <th className="table-th">Applies to</th>
                  <th className="table-th">Attach target</th>
                  <th className="table-th">Period</th>
                  <th className="table-th">Max</th>
                  <th className="table-th">Unit</th>
                  <th className="table-th">If exceeded</th>
                  <th className="table-th">Override</th>
                  <th className="table-th">Evidence required</th>
                  <th className="table-th">Source</th>
                  <th className="table-th"></th>
                </tr>
              </thead>
              <tbody>
                {contract.limits.map((l) => (
                  <tr key={l.id} className="row-hover">
                    <td className="table-td font-medium text-slate-800">{l.appliesTo}</td>
                    <td className="table-td">
                      <Badge tone="brand">{l.attachTarget}</Badge>
                    </td>
                    <td className="table-td">{l.period}</td>
                    <td className="table-td font-mono">{l.maxQuantity}</td>
                    <td className="table-td">{l.unit}</td>
                    <td className="table-td">{l.ifExceeded}</td>
                    <td className="table-td">
                      <Badge tone={l.overrideAllowed ? "amber" : "slate"}>
                        {l.overrideAllowed ? "Allowed" : "Not allowed"}
                      </Badge>
                    </td>
                    <td className="table-td">{l.evidenceRequired}</td>
                    <td className="table-td">
                      <SourceBadge source={l.source} />
                    </td>
                    <td className="table-td text-right">
                      {!readOnly && (
                        <div className="inline-flex items-center gap-1">
                          <IconBtn title="Edit" onClick={() => setLimitEditor({ ...l })}>
                            <Pencil size={12} />
                          </IconBtn>
                          <IconBtn title="Delete" onClick={() => deleteLimit(l)}>
                            <Trash2 size={12} />
                          </IconBtn>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* schedule editor */}
      <Modal
        open={Boolean(schedEditor)}
        onClose={() => setSchedEditor(null)}
        title={
          schedEditor && contract.schedules.some((x) => x.id === schedEditor.id)
            ? "Edit schedule"
            : "Add schedule"
        }
        width="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSchedEditor(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={saveSchedule}
              disabled={!schedEditor?.scheduleName.trim()}
            >
              Save
            </Button>
          </>
        }
      >
        {schedEditor && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <LabeledField label="Job role">
              <select
                value={schedEditor.serviceLineId}
                onChange={(e) =>
                  setSchedEditor({ ...schedEditor, serviceLineId: e.target.value })
                }
                className="input h-9 text-sm"
              >
                {contract.serviceLines.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </LabeledField>
            <LabeledField label="Time/day set">
              <input
                value={schedEditor.timeDaySet}
                onChange={(e) =>
                  setSchedEditor({ ...schedEditor, timeDaySet: e.target.value })
                }
                placeholder="e.g. Weekdays"
                className="input h-9 text-sm"
              />
            </LabeledField>
            <LabeledField label="Schedule name">
              <input
                value={schedEditor.scheduleName}
                onChange={(e) =>
                  setSchedEditor({ ...schedEditor, scheduleName: e.target.value })
                }
                placeholder="e.g. Day shift"
                className="input h-9 text-sm"
              />
            </LabeledField>
            <LabeledField label="Expected hours">
              <input
                type="number"
                min={0}
                step={0.5}
                value={schedEditor.expectedHours}
                onChange={(e) =>
                  setSchedEditor({
                    ...schedEditor,
                    expectedHours: parseFloat(e.target.value) || 0,
                  })
                }
                className="input h-9 text-sm"
              />
            </LabeledField>
            <LabeledField label="Start">
              <input
                value={schedEditor.start}
                onChange={(e) => setSchedEditor({ ...schedEditor, start: e.target.value })}
                placeholder="08:00"
                className="input h-9 text-sm"
              />
            </LabeledField>
            <LabeledField label="End">
              <input
                value={schedEditor.end}
                onChange={(e) => setSchedEditor({ ...schedEditor, end: e.target.value })}
                placeholder="17:00"
                className="input h-9 text-sm"
              />
            </LabeledField>
            <LabeledField label="Source">
              <select
                value={schedEditor.source}
                onChange={(e) =>
                  setSchedEditor({ ...schedEditor, source: e.target.value as SourceLabel })
                }
                className="input h-9 text-sm"
              >
                {SOURCE_LABELS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </LabeledField>
          </div>
        )}
      </Modal>

      {/* limit editor */}
      <Modal
        open={Boolean(limitEditor)}
        onClose={() => setLimitEditor(null)}
        title={
          limitEditor && contract.limits.some((x) => x.id === limitEditor.id)
            ? "Edit limit"
            : "Add limit"
        }
        width="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setLimitEditor(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={saveLimit}
              disabled={!limitEditor?.appliesTo.trim()}
            >
              Save
            </Button>
          </>
        }
      >
        {limitEditor && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <LabeledField label="Applies to">
              <input
                value={limitEditor.appliesTo}
                onChange={(e) =>
                  setLimitEditor({ ...limitEditor, appliesTo: e.target.value })
                }
                placeholder="e.g. Driller"
                className="input h-9 text-sm"
              />
            </LabeledField>
            <LabeledField label="Attach target">
              <select
                value={limitEditor.attachTarget}
                onChange={(e) =>
                  setLimitEditor({
                    ...limitEditor,
                    attachTarget: e.target.value as LimitAttachTarget,
                  })
                }
                className="input h-9 text-sm"
              >
                {LIMIT_TARGETS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </LabeledField>
            <LabeledField label="Period">
              <input
                value={limitEditor.period}
                onChange={(e) => setLimitEditor({ ...limitEditor, period: e.target.value })}
                placeholder="e.g. Per week"
                className="input h-9 text-sm"
              />
            </LabeledField>
            <LabeledField label="Max quantity">
              <input
                type="number"
                min={0}
                value={limitEditor.maxQuantity}
                onChange={(e) =>
                  setLimitEditor({
                    ...limitEditor,
                    maxQuantity: parseFloat(e.target.value) || 0,
                  })
                }
                className="input h-9 text-sm"
              />
            </LabeledField>
            <LabeledField label="Unit">
              <input
                value={limitEditor.unit}
                onChange={(e) => setLimitEditor({ ...limitEditor, unit: e.target.value })}
                placeholder="Hours / Days / Items"
                className="input h-9 text-sm"
              />
            </LabeledField>
            <LabeledField label="If exceeded">
              <input
                value={limitEditor.ifExceeded}
                onChange={(e) =>
                  setLimitEditor({ ...limitEditor, ifExceeded: e.target.value })
                }
                className="input h-9 text-sm"
              />
            </LabeledField>
            <LabeledField label="Override allowed">
              <select
                value={limitEditor.overrideAllowed ? "yes" : "no"}
                onChange={(e) =>
                  setLimitEditor({
                    ...limitEditor,
                    overrideAllowed: e.target.value === "yes",
                  })
                }
                className="input h-9 text-sm"
              >
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            </LabeledField>
            <LabeledField label="Evidence required">
              <input
                value={limitEditor.evidenceRequired}
                onChange={(e) =>
                  setLimitEditor({ ...limitEditor, evidenceRequired: e.target.value })
                }
                className="input h-9 text-sm"
              />
            </LabeledField>
            <LabeledField label="Source">
              <select
                value={limitEditor.source}
                onChange={(e) =>
                  setLimitEditor({ ...limitEditor, source: e.target.value as SourceLabel })
                }
                className="input h-9 text-sm"
              >
                {SOURCE_LABELS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </LabeledField>
          </div>
        )}
      </Modal>
    </div>
  );
}

function IconBtn({
  children,
  onClick,
  title,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className="inline-flex items-center justify-center w-7 h-7 rounded-md text-slate-500 hover:text-brand-700 hover:bg-slate-100"
    >
      {children}
    </button>
  );
}

function LabeledField({
  label,
  children,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="label mb-1">{label}</div>
      {children}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="p-5 text-sm text-slate-500 italic">{text}</div>;
}
