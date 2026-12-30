import { BriefcaseBusiness, Building2, MapPin, X } from "lucide-react";
import { Button, ModalShell, StatusBadge } from "../../../components/ui";

function DepartmentDetailsModal({ department, onClose }) {
  if (!department) return null;

  const head = department.departmentHead;

  return (
    <ModalShell
      open={Boolean(department)}
      onClose={onClose}
      ariaLabel={`Department details for ${department.departmentName}`}
      size="lg"
      showClose={false}
      bodyClassName="p-0"
    >
      <div>
        <div className="bg-indigo-600 p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
              <Building2 size={25} />
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close department details"
              className="rounded-lg p-2 transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X size={20} />
            </button>
          </div>

          <h2 className="mt-5 text-2xl font-bold">
            {department.departmentName}
          </h2>
          <p className="mt-1 text-sm text-indigo-100">{department.code}</p>
        </div>

        <div className="space-y-5 p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Description
            </p>
            <p className="mt-2 text-sm text-slate-700">
              {department.description || "No description provided"}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4">
              <MapPin size={19} className="text-indigo-600" />
              <p className="mt-2 text-xs text-slate-500">Location</p>
              <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                {department.location || "Not specified"}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <BriefcaseBusiness size={19} className="text-indigo-600" />
              <p className="mt-2 text-xs text-slate-500">Status</p>
              <div className="mt-2">
                <StatusBadge status={department.status} />
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Department Head
            </p>
            <p className="mt-2 text-sm font-semibold text-slate-800">
              {head
                ? `${head.personalInfo?.firstName || ""} ${head.personalInfo?.lastName || ""}`.trim()
                : "Not assigned"}
            </p>

            {head?.employmentInfo?.employeeCode && (
              <p className="mt-1 text-xs text-slate-500">
                Employee ID: {head.employmentInfo.employeeCode}
              </p>
            )}
          </div>

          <Button variant="secondary" onClick={onClose} className="w-full">
            Close Details
          </Button>
        </div>
      </div>
    </ModalShell>
  );
}

export default DepartmentDetailsModal;
