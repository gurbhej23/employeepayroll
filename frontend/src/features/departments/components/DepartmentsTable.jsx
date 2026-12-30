import {
  Building2,
  Eye,
  MapPin,
  Pencil,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  DataTable,
  StatusBadge,
} from "../../../components/ui";
import EmployeeAvatar from "../../../components/EmployeeAvatar";

function DepartmentsTable({
  departments,
  deletedDepartments,
  activeTab,
  loading,
  onView,
  onEdit,
  onDelete,
  onRestore,
}) {
  const rows = activeTab === "active" ? departments : deletedDepartments;
  const emptyDescription =
    activeTab === "active"
      ? "Create your first department to get started."
      : "There are no deleted departments.";

  return (
    <DataTable minWidth="min-w-[850px]">
      <thead className="bg-slate-50">
        <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          <th className="px-6 py-4">Department</th>
          <th className="px-6 py-4">Code</th>
          <th className="px-6 py-4">Location</th>
          <th className="px-6 py-4">Department Head</th>
          <th className="px-6 py-4">Status</th>
          <th className="px-6 py-4 text-right">Actions</th>
        </tr>
      </thead>

      <tbody className="divide-y divide-slate-100">
        {loading ? (
          <tr>
            <td colSpan="6" className="px-6 py-16 text-center">
              <RefreshCw
                size={25}
                aria-hidden="true"
                className="mx-auto animate-spin text-indigo-600"
              />
              <p className="mt-3 text-sm text-slate-500">
                Loading departments...
              </p>
            </td>
          </tr>
        ) : rows.length === 0 ? (
          <tr>
            <td colSpan="6" className="px-6 py-16 text-center">
              <Building2 size={35} className="mx-auto text-slate-300" />
              <p className="mt-3 font-semibold text-slate-700">
                No departments found
              </p>
              <p className="mt-1 text-sm text-slate-400">{emptyDescription}</p>
            </td>
          </tr>
        ) : (
          rows.map((department) => {
            const head = department.departmentHead;

            return (
              <tr
                key={department._id}
                className="transition hover:bg-slate-50"
              >
                <td className="px-6 py-4">
                  <div className="flex items-center justify-center gap-3">
                    <div>
                      <p className="font-semibold text-slate-800">
                        {department.departmentName}
                      </p>
                      <p className="mt-1 max-w-[220px] truncate text-xs text-slate-400">
                        {department.description || "No description"}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-6 py-4">
                  <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
                    {department.code}
                  </span>
                </td>

                <td className="px-6 py-4">
                  <div className="flex items-center justify-center gap-2 text-sm text-slate-600">
                    <MapPin size={15} className="text-slate-400" />
                    {department.location || "Not specified"}
                  </div>
                </td>

                <td className="px-6 py-4">
                  {head ? (
                    <div className="flex min-w-0 items-center justify-center gap-2.5">
                      <EmployeeAvatar
                        employee={head}
                        className="h-9 w-9 rounded-full text-xs"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-700">
                          {head.personalInfo?.firstName}{" "}
                          {head.personalInfo?.lastName}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {head.employmentInfo?.employeeCode || ""}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <span className="text-sm text-slate-400">Not assigned</span>
                  )}
                </td>

                <td className="px-6 py-4">
                  <StatusBadge status={department.status} />
                </td>

                <td className="px-6 py-4">
                  <div className="flex items-center justify-center gap-1">
                    <button
                      type="button"
                      onClick={() => onView(department)}
                      title="View department"
                      aria-label={`View ${department.departmentName}`}
                      className="rounded-lg p-2 text-blue-600 transition hover:bg-blue-50"
                    >
                      <Eye size={17} />
                    </button>

                    {activeTab === "active" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onEdit(department)}
                          title="Edit department"
                          aria-label={`Edit ${department.departmentName}`}
                          className="rounded-lg p-2 text-amber-600 transition hover:bg-amber-50"
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(department)}
                          title="Delete department"
                          aria-label={`Delete ${department.departmentName}`}
                          className="rounded-lg p-2 text-red-600 transition hover:bg-red-50"
                        >
                          <Trash2 size={17} />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onRestore(department)}
                        title="Restore department"
                        aria-label={`Restore ${department.departmentName}`}
                        className="rounded-lg p-2 text-slate-500 hover:bg-emerald-50 hover:text-emerald-600"
                      >
                        <RotateCcw size={17} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })
        )}
      </tbody>
    </DataTable>
  );
}

export default DepartmentsTable;
