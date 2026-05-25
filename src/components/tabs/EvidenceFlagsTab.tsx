import { useState } from "react";
import { FileText, Eye, AlertTriangle, Plus, Check, RotateCcw } from "lucide-react";
import type {
  ContractRecord,
  ReviewFlag,
  ReviewFlagStatus,
  ReviewReason,
  Severity,
  UploadedFile,
} from "../../types";
import { Card } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { SeverityPill } from "../ui/StatusPill";
import { Modal } from "../ui/Modal";
import { Tip } from "../ui/Tip";

const sevOrder: Record<Severity, number> = { Blocker: 0, Warning: 1, Info: 2 };

const SEVERITIES: Severity[] = ["Blocker", "Warning", "Info"];

const REASONS: ReviewReason[] = [
  "Missing required value",
  "Conflicting values",
  "Ambiguous classification",
  "Unmapped alias",
  "Unsupported inference",
  "Missing downstream behavior",
  "Broken reference",
  "Overlapping effective dates",
  "Missing evidence",
  "Requires user policy",
];

interface Props {
  contract: ContractRecord;
  onUpdate: (next: ContractRecord) => void;
}

export function EvidenceFlagsTab({ contract, onUpdate }: Props) {
  const [filter, setFilter] = useState<"all" | Severity>("all");
  const [statusFilter, setStatusFilter] = useState<"open" | "resolved" | "all">("open");
  const [draft, setDraft] = useState<ReviewFlag | null>(null);
  const [evidenceModal, setEvidenceModal] = useState<UploadedFile | null>(null);

  const flags = contract.reviewFlags
    .filter((f) => filter === "all" || f.severity === filter)
    .filter((f) => {
      const s = f.status ?? "Open";
      if (statusFilter === "all") return true;
      if (statusFilter === "open") return s === "Open";
      return s === "Resolved";
    })
    .sort((a, b) => sevOrder[a.severity] - sevOrder[b.severity]);

  const openOnly = contract.reviewFlags.filter((f) => (f.status ?? "Open") === "Open");
  const counts = openOnly.reduce(
    (acc, f) => ({ ...acc, [f.severity]: (acc[f.severity] ?? 0) + 1 }),
    { Blocker: 0, Warning: 0, Info: 0 } as Record<Severity, number>
  );

  const setStatus = (id: string, status: ReviewFlagStatus, resolutionNote?: string) => {
    onUpdate({
      ...contract,
      reviewFlags: contract.reviewFlags.map((f) =>
        f.id === id ? { ...f, status, resolutionNote } : f
      ),
    });
  };

  const startAddManual = () => {
    setDraft({
      id: `rf-manual-${Date.now()}`,
      section: "Manual",
      object: "",
      reason: "Requires user policy",
      severity: "Warning",
      requiredAction: "",
      status: "Open",
    });
  };

  const saveDraft = () => {
    if (!draft || !draft.object.trim() || !draft.requiredAction.trim()) return;
    onUpdate({
      ...contract,
      reviewFlags: [...contract.reviewFlags, draft],
    });
    setDraft(null);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <CountTile label="Open blockers" count={counts.Blocker} tone="rose" />
        <CountTile label="Open warnings" count={counts.Warning} tone="amber" />
        <CountTile label="Open info" count={counts.Info} tone="sky" />
      </div>

      <Card
        title={
          <span className="inline-flex items-center gap-2">
            Review flags
            <Tip>
              Each flag carries a section, object, reason, severity, required action,
              and (where available) supporting evidence.
            </Tip>
          </span>
        }
        description="Filter by severity and status. Resolve a flag to remove it from the active count."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <FilterGroup
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as typeof statusFilter)}
              options={[
                { id: "open", label: "Open" },
                { id: "resolved", label: "Resolved" },
                { id: "all", label: "All" },
              ]}
            />
            <FilterGroup
              value={filter}
              onChange={(v) => setFilter(v as typeof filter)}
              options={[
                { id: "all", label: "All sev" },
                ...SEVERITIES.map((s) => ({ id: s, label: s })),
              ]}
            />
            <Button size="sm" variant="primary" leftIcon={<Plus size={12} />} onClick={startAddManual}>
              Add manual flag
            </Button>
          </div>
        }
        noPadding
      >
        {flags.length === 0 ? (
          <div className="p-5 text-sm text-slate-500 italic">
            No review flags for this filter.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {flags.map((f) => {
              const isResolved = (f.status ?? "Open") === "Resolved";
              return (
                <li key={f.id} className="px-4 sm:px-5 py-3.5">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="flex items-start gap-2 min-w-0">
                      <span
                        className={`mt-0.5 ${isResolved ? "text-emerald-500" : "text-rose-500"}`}
                      >
                        {isResolved ? <Check size={14} /> : <AlertTriangle size={14} />}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-800">{f.object}</div>
                        <div className="text-[12px] text-slate-500">
                          {f.section} · {f.reason}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <SeverityPill severity={f.severity} />
                      <Badge tone={isResolved ? "green" : "amber"}>
                        {f.status ?? "Open"}
                      </Badge>
                      {isResolved ? (
                        <Button
                          size="sm"
                          leftIcon={<RotateCcw size={12} />}
                          onClick={() => setStatus(f.id, "Open", undefined)}
                        >
                          Reopen
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="primary"
                          leftIcon={<Check size={12} />}
                          onClick={() =>
                            setStatus(f.id, "Resolved", "Resolved via UI mock action")
                          }
                        >
                          Resolve
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 text-sm text-slate-700">
                    <span className="text-xs uppercase tracking-wider text-slate-400 mr-2">
                      Required action
                    </span>
                    {f.requiredAction}
                  </div>
                  {f.evidence && (
                    <div className="mt-2 inline-flex items-start gap-2 text-[12px] text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5">
                      <FileText size={12} className="text-slate-400 mt-0.5" />
                      <span>{f.evidence}</span>
                    </div>
                  )}
                  {isResolved && f.resolutionNote && (
                    <div className="mt-2 text-[11px] text-emerald-700 italic">
                      Resolution note: {f.resolutionNote}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card
        title="Evidence"
        description="Files attached to this contract scope."
        noPadding
      >
        {contract.uploadedFiles.length === 0 ? (
          <div className="p-5 text-sm text-slate-500 italic">
            No evidence files attached.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {contract.uploadedFiles.map((f) => (
              <li
                key={f.id}
                className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileText size={16} className="text-slate-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-800 truncate">{f.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {f.size} · uploaded {f.uploadedAt}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {f.detectedRoles.map((r, i) => (
                    <Badge key={i} tone="brand">
                      {r}
                    </Badge>
                  ))}
                  <button
                    type="button"
                    onClick={() => setEvidenceModal(f)}
                    className="inline-flex items-center gap-1 text-xs text-brand-700 hover:underline"
                  >
                    <Eye size={12} /> View
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Add-manual-flag modal */}
      <Modal
        open={Boolean(draft)}
        onClose={() => setDraft(null)}
        title="Add manual review flag"
        width="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={saveDraft}
              disabled={!draft?.object.trim() || !draft?.requiredAction.trim()}
            >
              Add flag
            </Button>
          </>
        }
      >
        {draft && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <LabeledField label="Section">
                <input
                  value={draft.section}
                  onChange={(e) => setDraft({ ...draft, section: e.target.value })}
                  className="input h-9 text-sm"
                />
              </LabeledField>
              <LabeledField label="Object">
                <input
                  value={draft.object}
                  onChange={(e) => setDraft({ ...draft, object: e.target.value })}
                  placeholder="e.g. PPE component"
                  className="input h-9 text-sm"
                />
              </LabeledField>
              <LabeledField label="Reason">
                <select
                  value={draft.reason}
                  onChange={(e) => setDraft({ ...draft, reason: e.target.value as ReviewReason })}
                  className="input h-9 text-sm"
                >
                  {REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </LabeledField>
              <LabeledField label="Severity">
                <select
                  value={draft.severity}
                  onChange={(e) => setDraft({ ...draft, severity: e.target.value as Severity })}
                  className="input h-9 text-sm"
                >
                  {SEVERITIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </LabeledField>
            </div>
            <LabeledField label="Required action">
              <input
                value={draft.requiredAction}
                onChange={(e) => setDraft({ ...draft, requiredAction: e.target.value })}
                className="input h-9 text-sm w-full"
              />
            </LabeledField>
            <LabeledField label="Evidence link (optional)">
              <input
                value={draft.evidence ?? ""}
                onChange={(e) =>
                  setDraft({ ...draft, evidence: e.target.value || undefined })
                }
                className="input h-9 text-sm w-full"
              />
            </LabeledField>
          </div>
        )}
      </Modal>

      {/* Evidence preview modal */}
      <Modal
        open={Boolean(evidenceModal)}
        onClose={() => setEvidenceModal(null)}
        title={evidenceModal?.name ?? ""}
        description="Mock preview — file content not embedded in prototype."
        width="md"
        footer={<Button onClick={() => setEvidenceModal(null)}>Close</Button>}
      >
        {evidenceModal && (
          <div className="space-y-3 text-sm">
            <div className="rounded-md border border-slate-200 p-3 bg-slate-50">
              <div className="text-slate-700">
                <strong>File:</strong> {evidenceModal.name}
              </div>
              <div className="text-slate-500 text-xs mt-1">
                {evidenceModal.size} · uploaded {evidenceModal.uploadedAt}
              </div>
            </div>
            {evidenceModal.detectedRoles.length > 0 && (
              <div>
                <div className="label mb-1">Detected roles</div>
                <div className="flex flex-wrap gap-1">
                  {evidenceModal.detectedRoles.map((r, i) => (
                    <Badge key={i} tone="brand">
                      {r}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

// =============================================================================
// Helpers
// =============================================================================

function CountTile({
  label,
  count,
  tone,
}: {
  label: string;
  count: number;
  tone: "rose" | "amber" | "sky";
}) {
  const colors =
    tone === "rose"
      ? "text-rose-700 bg-rose-50 border-rose-200"
      : tone === "amber"
      ? "text-amber-700 bg-amber-50 border-amber-200"
      : "text-sky-700 bg-sky-50 border-sky-200";
  return (
    <div className={`rounded-lg border ${colors} p-3 flex items-center justify-between`}>
      <div className="text-xs font-medium uppercase tracking-wide">{label}</div>
      <div className="text-2xl font-semibold">{count}</div>
    </div>
  );
}

function FilterGroup<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { id: T; label: string }[];
}) {
  return (
    <div className="inline-flex rounded-md border border-slate-200 overflow-hidden">
      {options.map((opt) => (
        <button
          key={opt.id}
          onClick={() => onChange(opt.id)}
          className={[
            "px-2.5 py-1 text-xs font-medium",
            value === opt.id
              ? "bg-brand-700 text-white"
              : "bg-white text-slate-600 hover:bg-slate-50",
          ].join(" ")}
        >
          {opt.label}
        </button>
      ))}
    </div>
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
