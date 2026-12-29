import { AlertTriangle, CheckCircle2 } from "lucide-react";
import ModalShell from "./ModalShell";
import Button from "./Button";

const tones = {
  danger: {
    icon: "bg-rose-50 text-rose-600 ring-rose-100",
    button: "bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-500",
  },
  success: {
    icon: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    button:
      "bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-500",
  },
  primary: {
    icon: "bg-indigo-50 text-indigo-600 ring-indigo-100",
    button: "bg-indigo-600 hover:bg-indigo-700 focus-visible:ring-indigo-500",
  },
};

export default function ConfirmDialog({
  open,
  title,
  description,
  onClose,
  onConfirm,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  loading = false,
  loadingLabel = "Please wait...",
  tone = "danger",
  icon: Icon,
}) {
  const style = tones[tone] || tones.danger;
  const ConfirmationIcon =
    Icon || (tone === "success" ? CheckCircle2 : AlertTriangle);

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      closeDisabled={loading}
      bodyClassName="px-5 py-5 sm:px-6"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            onClick={onClose}
            disabled={loading}
            variant="secondary"
            size="sm"
          >
            {cancelLabel}
          </Button>
          <Button
            onClick={onConfirm}
            loading={loading}
            variant={tone === "danger" ? "danger" : tone}
            size="sm"
          >
            {loading ? loadingLabel : confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-4">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${style.icon}`}
        >
          <ConfirmationIcon size={20} />
        </div>
        <p className="pt-0.5 text-sm leading-6 text-slate-600">{description}</p>
      </div>
    </ModalShell>
  );
}
