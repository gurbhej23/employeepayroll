import { Search, Trash2 } from "lucide-react";
import { Button, Input, Select } from "../../../components/ui";

const statusOptions = [
  { value: "ALL", label: "All Status" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
];

function DepartmentFilters({
  activeTab,
  search,
  statusFilter,
  totalDepartments,
  deletedCount,
  onTabChange,
  onSearchChange,
  onStatusChange,
}) {
  return (
    <>
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center">
        <div className="flex gap-2">
          <Button
            variant={activeTab === "active" ? "subtle" : "ghost"}
            size="sm"
            onClick={() => onTabChange("active")}
          >
            All Departments
          </Button>

          <Button
            variant={activeTab === "deleted" ? "subtle" : "ghost"}
            size="sm"
            onClick={() => onTabChange("deleted")}
          >
            <Trash2 size={15} />
            Deleted
          </Button>
        </div>

        <p className="text-xs text-slate-400">
          {activeTab === "active"
            ? `${totalDepartments} departments found`
            : `${deletedCount} deleted departments`}
        </p>
      </div>

      {activeTab === "active" && (
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 md:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              aria-hidden="true"
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <Input
              type="text"
              aria-label="Search departments"
              placeholder="Search by department name, code or location..."
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              className="w-full py-3 pl-11 pr-4"
            />
          </div>

          <div className="min-w-44">
            <Select
              ariaLabel="Filter departments by status"
              value={statusFilter}
              onChange={onStatusChange}
              className="w-full"
              options={statusOptions}
            />
          </div>
        </div>
      )}
    </>
  );
}

export default DepartmentFilters;
