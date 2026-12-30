import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { X } from "lucide-react";
import IconButton from "./IconButton";

const sizes = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  "3xl": "max-w-3xl",
  "4xl": "max-w-4xl",
};

export default function ModalShell({
  open,
  onClose,
  title,
  ariaLabel,
  description,
  eyebrow,
  size = "lg",
  children,
  footer,
  showClose = true,
  closeDisabled = false,
  panelClassName = "",
  bodyClassName = "",
  headerClassName = "",
}) {
  const accessibleTitle = title || ariaLabel || "Dialog";
  const handlePanelKeyDown = (event) => {
    if (event.key === "Escape" && !closeDisabled) {
      event.stopPropagation();
      onClose();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => {}}
      aria-label={ariaLabel}
      className="relative z-[60]"
    >
      <div
        aria-hidden="true"
        className="payroll-modal-backdrop fixed inset-0 bg-slate-950/55 backdrop-blur-sm transition-opacity"
      />

      <div className="fixed inset-0 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4 sm:p-6">
          <DialogPanel
            onKeyDownCapture={handlePanelKeyDown}
            className={`relative flex max-h-[calc(100dvh_-_2rem)] w-full ${
              sizes[size] || sizes.lg
            } flex-col overflow-hidden rounded-2xl border border-white/70 bg-white shadow-2xl ${panelClassName}`}
          >
            <div className="sr-only">
              <DialogTitle>{accessibleTitle}</DialogTitle>
            </div>

            {(title || description || eyebrow || showClose) && (
              <div
                className={`flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6 ${headerClassName}`}
              >
                <div className="min-w-0">
                  {eyebrow && (
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-indigo-600">
                      {eyebrow}
                    </p>
                  )}
                  {title && (
                    <h2 className="mt-0.5 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p className="mt-1 text-sm leading-5 text-slate-500">
                      {description}
                    </p>
                  )}
                </div>

                {showClose && (
                  <IconButton
                    onClick={onClose}
                    disabled={closeDisabled}
                    label="Close dialog"
                    icon={X}
                    className="!h-9 !w-9 shrink-0 text-slate-400 hover:text-slate-700"
                  />
                )}
              </div>
            )}

            <div className={`min-h-0 flex-1 overflow-y-auto ${bodyClassName}`}>
              {children}
            </div>

            {footer && (
              <div className="shrink-0 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6">
                {footer}
              </div>
            )}
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  );
}
