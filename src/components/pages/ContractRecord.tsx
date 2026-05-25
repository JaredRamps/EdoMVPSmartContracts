import { useMemo, useState } from "react";
import {
  Save,
  Send,
  PencilLine,
  Upload,
  IdCard,
  Layers3,
  Tags,
  Grid3x3,
  CalendarDays,
  Clock,
  Boxes,
  ReceiptText,
  ShieldAlert,
  PlayCircle,
} from "lucide-react";
import type {
  ContractRecord as ContractRecordType,
  UploadedFile,
  ContractVersion,
} from "../../types";
import { Button } from "../ui/Button";
import { StatusPill } from "../ui/StatusPill";
import { Tabs, type TabDef } from "../ui/Tabs";
import { VersionSwitcher } from "../contract/VersionSwitcher";
import { UploadExtractModal } from "../modals/UploadExtractModal";

import { IdentityReferencesTab } from "../tabs/IdentityReferencesTab";
import { ServiceLinesTab } from "../tabs/ServiceLinesTab";
import { JobVariantsTab } from "../tabs/JobVariantsTab";
import { RateMatrixTab } from "../tabs/RateMatrixTab";
import { SchedulesLimitsTab } from "../tabs/SchedulesLimitsTab";
import { TimeRulesTab } from "../tabs/TimeRulesTab";
import { ComponentsTab } from "../tabs/ComponentsTab";
import { InvoiceSummaryTab } from "../tabs/InvoiceSummaryTab";
import { EvidenceFlagsTab } from "../tabs/EvidenceFlagsTab";
import { ContractRuleTesterTab } from "../tabs/ContractRuleTesterTab";

interface Props {
  contract: ContractRecordType;
  allContracts: ContractRecordType[];
  onUpdate: (next: ContractRecordType) => void;
}

export function ContractRecord({ contract, onUpdate }: Props) {
  const [activeTab, setActiveTab] = useState("identity");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [savedTick, setSavedTick] = useState(0);

  const currentVersion = contract.versions.find((v) => v.id === contract.currentVersionId);
  const isReadOnly =
    currentVersion?.status === "Published" ||
    currentVersion?.status === "Replaced" ||
    currentVersion?.status === "Archived";

  const tabs: TabDef[] = useMemo(
    () => [
      { id: "identity", label: "Identity & References", icon: <IdCard size={14} /> },
      { id: "service-lines", label: "Job Roles", icon: <Layers3 size={14} />, count: contract.serviceLines.length },
      { id: "job-variants", label: "Job Variants", icon: <Tags size={14} />, count: contract.jobVariantDimensions.length },
      { id: "rate-matrix", label: "Customer Rate Matrix", icon: <Grid3x3 size={14} />, count: contract.rateRows.length },
      { id: "schedules", label: "Schedules & Limits", icon: <CalendarDays size={14} />, count: contract.schedules.length + contract.limits.length },
      { id: "time-rules", label: "Time Rules & Work Conditions", icon: <Clock size={14} />, count: contract.rateTiers.length + contract.workConditions.length },
      { id: "components", label: "Components", icon: <Boxes size={14} />, count: contract.components.length },
      { id: "invoice", label: "Invoice Summary Rules", icon: <ReceiptText size={14} />, count: contract.invoiceSummaryRules.length },
      {
        id: "review",
        label: "Evidence & Review Flags",
        icon: <ShieldAlert size={14} />,
        count: contract.reviewFlags.filter((f) => (f.status ?? "Open") === "Open").length,
      },
      { id: "tester", label: "Contract Rule Tester", icon: <PlayCircle size={14} /> },
    ],
    [contract]
  );

  const setVersion = (id: string) => {
    onUpdate({ ...contract, currentVersionId: id });
  };

  const createAmendment = () => {
    const base = currentVersion;
    if (!base) return;
    // Compute next vN.M label (bump minor when possible).
    const nextLabel = nextVersionLabel(contract.versions);
    const draft: ContractVersion = {
      id: `ver-draft-${Date.now()}`,
      label: nextLabel,
      meaning: "Draft amendment",
      status: "Draft",
      changeReason: `Amendment based on ${base.label} — ${base.meaning}.`,
    };
    onUpdate({
      ...contract,
      versions: [...contract.versions, draft],
      currentVersionId: draft.id,
    });
  };

  const saveDraft = () => {
    // Mock save — there's no backend; just flash a confirmation chip.
    setSavedTick(Date.now());
    window.setTimeout(() => setSavedTick(0), 1800);
  };

  const publishVersion = () => {
    if (!currentVersion) return;
    const today = new Date().toISOString().slice(0, 10);
    const nextVersions = contract.versions.map((v) => {
      if (v.id === currentVersion.id) {
        return {
          ...v,
          status: "Published" as const,
          effectiveFrom: v.effectiveFrom ?? today,
          meaning: v.meaning === "Draft amendment" ? `Effective ${today}` : v.meaning,
        };
      }
      // Auto end-date any previously Published version with no end-date.
      if (v.status === "Published" && !v.effectiveTo) {
        return { ...v, status: "Replaced" as const, effectiveTo: today, replacedByVersionId: currentVersion.id };
      }
      return v;
    });
    onUpdate({ ...contract, versions: nextVersions });
  };

  return (
    <main className="pb-12">
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-semibold text-slate-900 truncate">
                {contract.name}
              </h1>
              {currentVersion && <StatusPill status={currentVersion.status} />}
              {isReadOnly && (
                <span className="text-[11px] text-slate-500 italic">read-only</span>
              )}
              {savedTick > 0 && (
                <span className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2 py-0.5">
                  Draft saved
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              {contract.description}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <VersionSwitcher
              versions={contract.versions}
              currentId={contract.currentVersionId}
              onChange={setVersion}
            />
            <Button leftIcon={<Upload size={14} />} onClick={() => setUploadOpen(true)}>
              Upload supporting files
            </Button>
            {isReadOnly ? (
              <Button
                variant="primary"
                leftIcon={<PencilLine size={14} />}
                onClick={createAmendment}
              >
                Create amendment
              </Button>
            ) : (
              <>
                <Button leftIcon={<Save size={14} />} onClick={saveDraft}>
                  Save draft
                </Button>
                <Button variant="primary" leftIcon={<Send size={14} />} onClick={publishVersion}>
                  Publish version
                </Button>
              </>
            )}
          </div>
        </div>
      </section>

      <Tabs tabs={tabs} active={activeTab} onChange={setActiveTab} />

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6">
        {activeTab === "identity" && (
          <IdentityReferencesTab contract={contract} onUpdate={onUpdate} readOnly={isReadOnly} />
        )}
        {activeTab === "service-lines" && (
          <ServiceLinesTab contract={contract} onUpdate={onUpdate} readOnly={isReadOnly} />
        )}
        {activeTab === "job-variants" && (
          <JobVariantsTab contract={contract} onUpdate={onUpdate} readOnly={isReadOnly} />
        )}
        {activeTab === "rate-matrix" && (
          <RateMatrixTab contract={contract} onUpdate={onUpdate} readOnly={isReadOnly} />
        )}
        {activeTab === "schedules" && (
          <SchedulesLimitsTab contract={contract} onUpdate={onUpdate} readOnly={isReadOnly} />
        )}
        {activeTab === "time-rules" && (
          <TimeRulesTab contract={contract} onUpdate={onUpdate} readOnly={isReadOnly} />
        )}
        {activeTab === "components" && (
          <ComponentsTab contract={contract} onUpdate={onUpdate} readOnly={isReadOnly} />
        )}
        {activeTab === "invoice" && (
          <InvoiceSummaryTab contract={contract} onUpdate={onUpdate} readOnly={isReadOnly} />
        )}
        {activeTab === "review" && (
          <EvidenceFlagsTab contract={contract} onUpdate={onUpdate} />
        )}
        {activeTab === "tester" && <ContractRuleTesterTab contract={contract} />}
      </div>

      <UploadExtractModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        contextLabel={`${contract.name} · ${currentVersion?.label ?? ""}`}
        existingFiles={contract.uploadedFiles}
        onAttach={(files: UploadedFile[]) =>
          onUpdate({
            ...contract,
            uploadedFiles: [...contract.uploadedFiles, ...files],
          })
        }
      />
    </main>
  );
}

function nextVersionLabel(versions: ContractVersion[]): string {
  // Parse labels like "v1.4" and bump the minor; fall back to "vN+1" when shape mismatches.
  const parsed = versions
    .map((v) => /^v(\d+)\.(\d+)/.exec(v.label))
    .filter((m): m is RegExpExecArray => Boolean(m))
    .map((m) => ({ major: parseInt(m[1], 10), minor: parseInt(m[2], 10) }));
  if (parsed.length === 0) return `v${versions.length + 1}.0`;
  const maxMajor = Math.max(...parsed.map((p) => p.major));
  const maxMinorInMajor = Math.max(
    ...parsed.filter((p) => p.major === maxMajor).map((p) => p.minor)
  );
  return `v${maxMajor}.${maxMinorInMajor + 1}`;
}
