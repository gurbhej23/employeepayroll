import { useEffect, useState } from "react";
import { Button, Input, ModalShell, Select, Textarea } from "../../../components/ui";

function DepartmentFormModal({
  open,
  onClose,
  onSubmit,
  editing,
  employees,
  saving,
}) {
  const [form, setForm] = useState({
    departmentName: "",
    code: "",
    description: "",
    location: "",
    departmentHead: "",
    status: "ACTIVE",
  });
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;

    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setError("");
      setForm({
        departmentName: editing?.departmentName || "",
        code: editing?.code || "",
        description: editing?.description || "",
        location: editing?.location || "",
        departmentHead:
          editing?.departmentHead?._id || editing?.departmentHead || "",
        status: editing?.status || "ACTIVE",
      });
    });

    return () => {
      active = false;
    };
  }, [open, editing]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!form.departmentName.trim() || !form.code.trim()) {
      setError("Department name and department code are required.");
      return;
    }

    onSubmit({
      ...form,
      departmentName: form.departmentName.trim(),
      code: form.code.trim().toUpperCase(),
      departmentHead: form.departmentHead || null,
    });
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={editing ? "Edit Department" : "Create Department"}
      description={
        editing
          ? "Update department information."
          : "Add a new department to your organization."
      }
      size="2xl"
      bodyClassName="p-5 sm:p-6"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Department Name *
            </span>
            <Input
              name="departmentName"
              value={form.departmentName}
              onChange={handleChange}
              placeholder="e.g. Human Resources"
              className="!rounded-xl !border-slate-300 !px-4 !py-3"
              required
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Department Code *
            </span>
            <Input
              name="code"
              value={form.code}
              onChange={handleChange}
              placeholder="e.g. HR001"
              className="!rounded-xl !border-slate-300 !px-4 !py-3 uppercase"
              required
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Location
            </span>
            <Input
              name="location"
              value={form.location}
              onChange={handleChange}
              placeholder="e.g. Ludhiana"
              className="!rounded-xl !border-slate-300 !px-4 !py-3"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Department Head
            </span>
            <Select
              name="departmentHead"
              ariaLabel="Department head"
              value={form.departmentHead}
              onChange={(departmentHead) =>
                setForm((previous) => ({ ...previous, departmentHead }))
              }
              options={[
                { value: "", label: "No department head" },
                ...employees.map((employee) => ({
                  value: employee._id,
                  label:
                    `${employee.personalInfo?.firstName || ""} ${employee.personalInfo?.lastName || ""} (${employee.employmentInfo?.employeeCode || ""})`.trim(),
                })),
              ]}
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Department Status
            </span>
            <Select
              name="status"
              ariaLabel="Department status"
              value={form.status}
              onChange={(status) =>
                setForm((previous) => ({ ...previous, status }))
              }
              options={[
                { value: "ACTIVE", label: "Active" },
                { value: "INACTIVE", label: "Inactive" },
              ]}
            />
          </label>
        </div>

        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">
            Description
          </span>
          <Textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={4}
            placeholder="Enter department description..."
            className="!resize-none !rounded-xl !border-slate-300 !px-4 !py-3"
          />
        </label>

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            className="!border-slate-300 !text-slate-600"
          >
            Cancel
          </Button>
          <Button type="submit" disabled={saving} className="px-6">
            {saving
              ? "Saving..."
              : editing
                ? "Update Department"
                : "Create Department"}
          </Button>
        </div>
      </form>
    </ModalShell>
  );
}

export default DepartmentFormModal;
