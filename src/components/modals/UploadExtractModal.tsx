import { useMemo, useState } from "react";
import { Upload, FileText, Sparkles, CheckCircle2, ArrowRight } from "lucide-react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import type { UploadedFile, ExtractedRoleHit } from "../../types";

interface Props {
  open: boolean;
  onClose: () => void;
  contextLabel: string;
  existingFiles: UploadedFile[];
  onAttach: (files: UploadedFile[]) => void;
}

const SAMPLE_FILES_TO_ADD: UploadedFile[] = [
  {
    id: "f-new-1",
    name: "Customer-Rate-Amendment-2026-Q2.pdf",
    size: "1.4 MB",
    uploadedAt: new Date().toISOString().slice(0, 10),
    detectedRoles: ["customer rates", "time rules", "components"],
  },
  {
    id: "f-new-2",
    name: "STS_April_2026_signed.pdf",
    size: "812 KB",
    uploadedAt: new Date().toISOString().slice(0, 10),
    detectedRoles: ["signed timesheet evidence"],
  },
  {
    id: "f-new-3",
    name: "PPE-Receipts-April.pdf",
    size: "256 KB",
    uploadedAt: new Date().toISOString().slice(0, 10),
    detectedRoles: ["receipt evidence"],
  },
];

const ROLE_HITS: ExtractedRoleHit[] = [
  {
    role: "customer rates",
    document: "Customer-Rate-Amendment-2026-Q2.pdf",
    excerpt: "Schedule B-2 (revised) — Radio Operator 13+ months: USD 32.75/hr",
  },
  {
    role: "time rules",
    document: "Customer-Rate-Amendment-2026-Q2.pdf",
    excerpt: "OT 1: 1.5x first 4 hours over 84/week; OT 2: 2.0x next 4; OT 3: 3.0x remainder.",
  },
  {
    role: "components",
    document: "Customer-Rate-Amendment-2026-Q2.pdf",
    excerpt: "PPE recharged at cost +5%. Accommodation pass-through.",
  },
  {
    role: "signed timesheet evidence",
    document: "STS_April_2026_signed.pdf",
    excerpt: "Operational artifact — routes to STS comparison/draft module. Not a reusable rule.",
    routesTo: "STS comparison module",
  },
  {
    role: "receipt evidence",
    document: "PPE-Receipts-April.pdf",
    excerpt: "Operational artifact — routes to Ad hoc Request / Receipt workflow. Not a reusable rule.",
    routesTo: "Ad hoc Request / Receipt workflow",
  },
];

type Step = "attach" | "extract" | "review";

export function UploadExtractModal({
  open,
  onClose,
  contextLabel,
  existingFiles,
  onAttach,
}: Props) {
  const [step, setStep] = useState<Step>("attach");
  const [stagedFiles, setStagedFiles] = useState<UploadedFile[]>([]);
  const [extracted, setExtracted] = useState(false);

  const allFilesInModal = useMemo(
    () => [...existingFiles, ...stagedFiles],
    [existingFiles, stagedFiles]
  );

  const close = () => {
    onClose();
    setTimeout(() => {
      setStep("attach");
      setStagedFiles([]);
      setExtracted(false);
    }, 200);
  };

  const handleSimulateUpload = () => {
    setStagedFiles(SAMPLE_FILES_TO_ADD);
    setStep("extract");
  };

  const handleExtract = () => {
    setExtracted(true);
    setStep("review");
  };

  const handleApply = () => {
    onAttach(stagedFiles);
    close();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Upload & extract setup"
      description={`Context: ${contextLabel}`}
      width="lg"
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          {step === "attach" && (
            <Button variant="primary" leftIcon={<Upload size={14} />} onClick={handleSimulateUpload}>
              Simulate file upload
            </Button>
          )}
          {step === "extract" && (
            <Button
              variant="primary"
              leftIcon={<Sparkles size={14} />}
              onClick={handleExtract}
            >
              Extract setup from selected files
            </Button>
          )}
          {step === "review" && (
            <Button variant="primary" leftIcon={<CheckCircle2 size={14} />} onClick={handleApply}>
              Apply detected items
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-5">
        <Stepper step={step} />

        {step === "attach" && (
          <div>
            <h4 className="text-sm font-semibold text-slate-800 mb-2">
              Attach files to this context
            </h4>
            <p className="text-xs text-slate-500 mb-3">
              Upload from anywhere — customer profile, a contract record, or a draft
              version. Files are simply attached to the context. Use <em>Extract setup
              from selected files</em> to detect what each file contains.
            </p>
            <div className="rounded-lg border-2 border-dashed border-slate-300 p-8 text-center bg-slate-50">
              <Upload size={28} className="mx-auto text-slate-400" />
              <div className="mt-2 text-sm text-slate-700">
                Drop files here, or click <em>Simulate file upload</em> below
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                PDF, DOCX, XLSX, MSG, EML supported
              </div>
            </div>
            {existingFiles.length > 0 && (
              <div className="mt-5">
                <div className="label mb-2">Already attached</div>
                <ul className="space-y-1.5">
                  {existingFiles.map((f) => (
                    <li
                      key={f.id}
                      className="flex items-center gap-2 text-sm text-slate-700"
                    >
                      <FileText size={14} className="text-slate-400" />
                      <span>{f.name}</span>
                      <span className="text-xs text-slate-400">· {f.size}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {step === "extract" && (
          <div>
            <h4 className="text-sm font-semibold text-slate-800 mb-2">
              Files attached — ready to extract
            </h4>
            <ul className="space-y-2">
              {allFilesInModal.map((f) => (
                <li
                  key={f.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-slate-200 px-3 py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText size={16} className="text-slate-400 shrink-0" />
                    <span className="text-sm text-slate-700 truncate">{f.name}</span>
                    <span className="text-[11px] text-slate-400 shrink-0">· {f.size}</span>
                  </div>
                  <Badge tone={stagedFiles.includes(f) ? "violet" : "slate"}>
                    {stagedFiles.includes(f) ? "New" : "Existing"}
                  </Badge>
                </li>
              ))}
            </ul>
            <div className="mt-4 text-xs text-slate-500">
              Extraction does not assume a fixed document type. It detects the roles
              present in each file and lets you decide what to do with them.
            </div>
          </div>
        )}

        {step === "review" && extracted && (
          <div className="space-y-5">
            <div>
              <h4 className="text-sm font-semibold text-slate-800 mb-1">
                Detected roles
              </h4>
              <p className="text-xs text-slate-500 mb-3">
                Roles describe what was found in each file. Operational artifacts (signed
                timesheets, receipts, award sheets) route to other modules — they do not
                automatically become reusable contract rules.
              </p>
              <ul className="space-y-2">
                {ROLE_HITS.map((h, i) => (
                  <li
                    key={i}
                    className="rounded-md border border-slate-200 p-3 bg-white"
                  >
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <Badge tone="brand">{h.role}</Badge>
                        <span className="text-xs text-slate-500">{h.document}</span>
                      </div>
                      {h.routesTo && (
                        <Badge tone="violet" title="Routed to operational module">
                          <ArrowRight size={10} className="mr-1" />
                          {h.routesTo}
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-slate-600 mt-2 leading-snug">
                      {h.excerpt}
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-slate-800 mb-2">
                Review flags generated
              </h4>
              <ul className="space-y-1.5 text-sm">
                <li className="flex items-start gap-2">
                  <Badge tone="amber">Warning</Badge>
                  <span>
                    Bonus/allowance cost +X% present without component classification.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Badge tone="sky">Info</Badge>
                  <span>
                    Sunday treatment unchanged from prior version — confirm before
                    publishing.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

function Stepper({ step }: { step: Step }) {
  const items: { id: Step; label: string }[] = [
    { id: "attach", label: "Attach files" },
    { id: "extract", label: "Extract setup" },
    { id: "review", label: "Review detected roles" },
  ];
  const order: Step[] = ["attach", "extract", "review"];
  const idx = order.indexOf(step);
  return (
    <ol className="flex items-center gap-2">
      {items.map((it, i) => {
        const past = i < idx;
        const active = i === idx;
        return (
          <li key={it.id} className="flex items-center gap-2">
            <span
              className={[
                "inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-semibold",
                past
                  ? "bg-emerald-100 text-emerald-700"
                  : active
                  ? "bg-brand-700 text-white"
                  : "bg-slate-100 text-slate-500",
              ].join(" ")}
            >
              {past ? <CheckCircle2 size={12} /> : i + 1}
            </span>
            <span
              className={[
                "text-xs font-medium",
                active ? "text-slate-800" : past ? "text-slate-600" : "text-slate-400",
              ].join(" ")}
            >
              {it.label}
            </span>
            {i < items.length - 1 && (
              <span className="w-8 h-px bg-slate-200 ml-1 mr-1" />
            )}
          </li>
        );
      })}
    </ol>
  );
}
