import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Landmark,
  ShieldCheck,
  ShieldAlert,
  Search,
  RefreshCw,
  Eye,
  Pencil,
  Trash2,
  CheckCircle,
  Plus,
  X,
  Save,
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import useUrlQueryState from "../../hooks/useUrlQueryState";
import {
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  IconButton,
  Input,
  Select,
  StatCard,
  ToastNotice,
  PaginationControls,
} from "../../components/ui";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";
import EmployeeAvatar from "../../components/EmployeeAvatar";

const initialFormData = {
  employeeId: "",
  accountHolderName: "",
  accountNumber: "",
  bankName: "",
  branchName: "",
  ifscCode: "",
  accountType: "SAVINGS",
};

const BankDetails = () => {
  const { accessToken } = useAuth();

  const [urlState, setUrlState] = useUrlQueryState({
    page: 1,
    deletedPage: 1,
    search: "",
    deleted: false,
  });
  const { page, deletedPage, search } = urlState;
  const showDeleted = urlState.deleted;
  const setPage = (value) => setUrlState("page", value);
  const setDeletedPage = (value) => setUrlState("deletedPage", value);
  const setSearch = (value) => setUrlState({ search: value, page: 1 });
  const setShowDeleted = (value) => setUrlState("deleted", value);

  const [bankDetails, setBankDetails] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, limit: 10, totalItems: 0, totalPages: 0 });
  const [deletedPagination, setDeletedPagination] = useState({ currentPage: 1, limit: 10, totalItems: 0, totalPages: 0 });
  const [employees, setEmployees] = useState([]);

  const [loading, setLoading] = useState(true);

  const [showFormModal, setShowFormModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [selectedBankDetails, setSelectedBankDetails] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  const [formData, setFormData] = useState(initialFormData);

  const [deletedBankDetails, setDeletedBankDetails] = useState([]);

  const [notification, setNotification] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const headers = {
    Authorization: `Bearer ${accessToken}`,
  };

  // ----------------------------------
  // NOTIFICATION
  // ----------------------------------

  const showNotification = useCallback((message, type = "success") => {
    setNotification({
      show: true,
      message,
      type,
    });

    setTimeout(() => {
      setNotification((prev) => ({
        ...prev,
        show: false,
      }));
    }, 3000);
  }, []);

  // ----------------------------------
  // GET ALL BANK DETAILS
  // ----------------------------------

  const fetchBankDetails = async (requestedPage = page) => {
    try {
      setLoading(true);

      const response = await api.get("/bank-details", {
        headers,
        params: { page: requestedPage, limit: 10, view: "list" },
      });

      setBankDetails(response.data.bankDetails || []);
      setPagination(response.data.pagination || { currentPage: requestedPage, limit: 10, totalItems: response.data.count || 0, totalPages: Math.ceil((response.data.count || 0) / 10) });
    } catch (error) {
      console.error("Fetch bank details error:", error);

      showNotification(
        error.response?.data?.message || "Failed to fetch bank details",
        "error",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!accessToken) return;

    let active = true;
    const headers = {
      Authorization: `Bearer ${accessToken}`,
    };

    api
      .get("/bank-details", { headers, params: { page, limit: 10 } })
      .then((response) => {
        if (active) {
          setBankDetails(response.data.bankDetails || []);
          setPagination(response.data.pagination || { currentPage: page, limit: 10, totalItems: response.data.count || 0, totalPages: Math.ceil((response.data.count || 0) / 10) });
        }
      })
      .catch((error) => {
        if (!active) return;
        console.error("Fetch bank details error:", error);
        showNotification(
          error.response?.data?.message || "Failed to fetch bank details",
          "error",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    api
      .get("/employees", { headers, params: { page: 1, limit: 100 } })
      .then((response) => {
        if (!active) return;
        setEmployees(response.data.employees || response.data.data || []);
      })
      .catch((error) => {
        if (!active) return;
        console.error("Fetch employees error:", error);
        showNotification(
          error.response?.data?.message || "Failed to fetch employees",
          "error",
        );
      });

    return () => {
      active = false;
    };
  }, [accessToken, showNotification, page]);

  // ----------------------------------
  // EMPLOYEE NAME
  // ----------------------------------

  const getEmployeeName = (employee) => {
    if (!employee) return "Unknown Employee";

    const personalInfo = employee.personalInfo || {};

    return (
      [personalInfo.firstName, personalInfo.middleName, personalInfo.lastName]
        .filter(Boolean)
        .join(" ") || "Unknown Employee"
    );
  };

  // ----------------------------------
  // SEARCH
  // ----------------------------------

  const filteredBankDetails = useMemo(() => {
    return bankDetails.filter((item) => {
      const employeeName = getEmployeeName(item.employeeId);

      const employeeCode = item.employeeId?.employmentInfo?.employeeCode || "";

      const searchText = search.toLowerCase();

      return (
        employeeName.toLowerCase().includes(searchText) ||
        employeeCode.toLowerCase().includes(searchText) ||
        (item.bankName || "").toLowerCase().includes(searchText) ||
        (item.accountHolderName || "").toLowerCase().includes(searchText) ||
        (item.ifscCode || "").toLowerCase().includes(searchText)
      );
    });
  }, [bankDetails, search]);

  // ----------------------------------
  // STATISTICS
  // ----------------------------------

  const totalAccounts = bankDetails.length;

  const verifiedAccounts = bankDetails.filter((item) => item.isVerified).length;

  const pendingAccounts = bankDetails.filter((item) => !item.isVerified).length;

  // ----------------------------------
  // INPUT HANDLER
  // ----------------------------------

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ----------------------------------
  // OPEN ADD MODAL
  // ----------------------------------

  const handleAddClick = () => {
    setIsEditing(false);
    setSelectedBankDetails(null);
    setFormData(initialFormData);
    setShowFormModal(true);
  };

  // ----------------------------------
  // OPEN EDIT MODAL
  // ----------------------------------

  const handleEdit = (item) => {
    setSelectedBankDetails(item);
    setIsEditing(true);

    setFormData({
      employeeId: item.employeeId?._id || "",
      accountHolderName: item.accountHolderName || "",
      // API returns a masked account number.
      // Keep this blank unless the user enters a new number.
      accountNumber: "",
      bankName: item.bankName || "",
      branchName: item.branchName || "",
      ifscCode: item.ifscCode || "",
      accountType: item.accountType || "SAVINGS",
    });

    setShowFormModal(true);
  };

  // ----------------------------------
  // ADD BANK DETAILS
  // ----------------------------------

  const handleAddBankDetails = async () => {
    try {
      const response = await api.post("/bank-details", formData, { headers });

      showNotification(
        response.data.message || "Bank details added successfully",
      );

      setShowFormModal(false);
      setFormData(initialFormData);

      await fetchBankDetails();
    } catch (error) {
      console.error("Add bank details error:", error);

      showNotification(
        error.response?.data?.message || "Failed to add bank details",
        "error",
      );
    }
  };

  // ----------------------------------
  // UPDATE BANK DETAILS
  // ----------------------------------

  const handleUpdateBankDetails = async () => {
    try {
      if (!selectedBankDetails?._id) {
        showNotification("Bank details ID is missing", "error");
        return;
      }

      const updateData = {
        accountHolderName: formData.accountHolderName.trim(),
        bankName: formData.bankName.trim(),
        branchName: formData.branchName.trim(),
        ifscCode: formData.ifscCode.trim().toUpperCase(),
        accountType: formData.accountType,
      };

      // Only send account number if a new one was entered.
      if (formData.accountNumber.trim()) {
        updateData.accountNumber = formData.accountNumber.trim();
      }

      // IMPORTANT: Backend route uses PUT, not PATCH.
      const response = await api.put(
        `/bank-details/${selectedBankDetails._id}`,
        updateData,
        { headers },
      );

      showNotification(
        response.data.message || "Bank details updated successfully",
      );

      setShowFormModal(false);
      setSelectedBankDetails(null);
      setFormData(initialFormData);

      await fetchBankDetails();
    } catch (error) {
      console.error("Update bank details error:", error);

      showNotification(
        error.response?.data?.message || "Failed to update bank details",
        "error",
      );
    }
  };

  // ----------------------------------
  // FORM SUBMIT
  // ----------------------------------

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.accountHolderName.trim()) {
      showNotification("Please enter account holder name", "error");
      return;
    }

    if (!formData.bankName.trim()) {
      showNotification("Please enter bank name", "error");
      return;
    }

    if (!formData.ifscCode.trim()) {
      showNotification("Please enter IFSC code", "error");
      return;
    }

    if (!isEditing && !formData.accountNumber.trim()) {
      showNotification("Please enter account number", "error");
      return;
    }

    if (!isEditing && !formData.employeeId) {
      showNotification("Please select an employee", "error");
      return;
    }

    if (isEditing) {
      await handleUpdateBankDetails();
    } else {
      await handleAddBankDetails();
    }
  };

  // ----------------------------------
  // VIEW BANK DETAILS
  // ----------------------------------

  const handleView = (item) => {
    setSelectedBankDetails(item);
    setShowViewModal(true);
  };

  // ----------------------------------
  // DELETE MODAL
  // ----------------------------------

  const handleDeleteClick = (item) => {
    setSelectedBankDetails(item);
    setShowDeleteModal(true);
  };

  // ----------------------------------
  // DELETE BANK DETAILS
  // ----------------------------------

  const handleDelete = async () => {
    try {
      const response = await api.delete(
        `/bank-details/${selectedBankDetails._id}`,
        { headers },
      );

      showNotification(
        response.data.message || "Bank details deleted successfully",
      );

      setShowDeleteModal(false);
      setSelectedBankDetails(null);

      await fetchBankDetails();
    } catch (error) {
      console.error("Delete bank details error:", error);

      showNotification(
        error.response?.data?.message || "Failed to delete bank details",
        "error",
      );
    }
  };

  // ----------------------------------
  // VERIFY BANK DETAILS
  // ----------------------------------

  const handleVerify = async (item) => {
    try {
      const response = await api.patch(
        `/bank-details/${item._id}/verify`,
        {},
        { headers },
      );

      showNotification(
        response.data.message || "Bank details verified successfully",
      );

      await fetchBankDetails();
    } catch (error) {
      console.error("Verify bank details error:", error);

      showNotification(
        error.response?.data?.message || "Failed to verify bank details",
        "error",
      );
    }
  };

  // ----------------------------------
  // CLOSE FORM MODAL
  // ----------------------------------

  const closeFormModal = () => {
    setShowFormModal(false);
    setSelectedBankDetails(null);
    setFormData(initialFormData);
  };

  const fetchDeletedBankDetails = async (requestedPage = deletedPage) => {
    try {
      const response = await api.get("/bank-details/deleted", {
        headers,
        params: { page: requestedPage, limit: 10, view: "list" },
      });

      setDeletedBankDetails(response.data.bankDetails || []);
      setDeletedPagination(response.data.pagination || { currentPage: requestedPage, limit: 10, totalItems: response.data.count || 0, totalPages: Math.ceil((response.data.count || 0) / 10) });
    } catch (error) {
      showNotification(
        error.response?.data?.message || "Failed to fetch deleted bank details",
        "error",
      );
    }
  };

  const handleRestore = async (id) => {
    try {
      const response = await api.patch(
        `/bank-details/${id}/restore`,
        {},
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
      );

      showNotification(response.data.message, "success");

      await fetchBankDetails();
      await fetchDeletedBankDetails();
    } catch (error) {
      console.error("Restore error:", error.response?.data);

      showNotification(
        error.response?.data?.message || "Failed to restore bank details",
        "error",
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* NOTIFICATION */}

      <ToastNotice
        message={notification.show ? notification.message : ""}
        type={notification.type === "success" ? "success" : "error"}
        onClose={() => setNotification((prev) => ({ ...prev, show: false }))}
      />

      <PageHeader
        eyebrow="Finance & Compensation"
        title="Bank Details"
        description="Manage and verify employee bank information."
        icon={Landmark}
        actions={
          <>
            <PageHeaderAction
              icon={showDeleted ? Eye : Trash2}
              onClick={() => {
                setShowDeleted(!showDeleted);
                fetchDeletedBankDetails();
              }}
            >
              {showDeleted ? "Hide Deleted" : "Deleted Bank Details"}
            </PageHeaderAction>
            <PageHeaderAction
              icon={Plus}
              variant="primary"
              onClick={handleAddClick}
            >
              Add Bank Details
            </PageHeaderAction>
          </>
        }
      />

      {/* STATISTICS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total Accounts"
          value={totalAccounts}
          description="Registered employee accounts"
          icon={Landmark}
          color="blue"
        />

        <StatCard
          title="Verified Accounts"
          value={verifiedAccounts}
          description="Accounts cleared for payroll"
          icon={ShieldCheck}
          color="green"
        />

        <StatCard
          title="Pending Verification"
          value={pendingAccounts}
          description="Awaiting bank verification"
          icon={ShieldAlert}
          color="orange"
        />
      </div>

      {/* TABLE CARD */}

      <Card className="overflow-hidden">
        {/* SEARCH AND REFRESH */}

        <div className="flex flex-col justify-between gap-3 border-b border-gray-200 p-4 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-sm">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <Input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search employee, bank, IFSC..."
              className="w-full rounded-lg py-2.5 pl-10 pr-4"
            />
          </div>

          <Button
            variant="secondary"
            size="sm"
            type="button"
            onClick={fetchBankDetails}
          >
            <RefreshCw size={16} />
            Refresh
          </Button>
        </div>

        {/* TABLE */}

        <DataTable minWidth="min-w-[850px]">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-4">Employee</th>
                <th className="px-5 py-4">Account Holder</th>
                <th className="px-5 py-4">Bank</th>
                <th className="px-5 py-4">Account Number</th>
                <th className="px-5 py-4">IFSC</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-center">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td
                    colSpan="7"
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    Loading bank details...
                  </td>
                </tr>
              ) : filteredBankDetails.length === 0 ? (
                <tr>
                  <td
                    colSpan="7"
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    No bank details found.
                  </td>
                </tr>
              ) : (
                filteredBankDetails.map((item) => (
                  <tr key={item._id} className="transition hover:bg-gray-50">
                    <td className="px-5 py-4">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <EmployeeAvatar
                          employee={item.employeeId}
                          name={getEmployeeName(item.employeeId)}
                          className="h-9 w-9 rounded-full text-xs"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-800">
                            {getEmployeeName(item.employeeId)}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {item.employeeId?.employmentInfo?.employeeCode || "-"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-700">
                      {item.accountHolderName}
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-700">
                      {item.bankName}
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-700">
                      {item.accountNumber || "Not available"}
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-700">
                      {item.ifscCode}
                    </td>

                    <td className="px-5 py-4">
                      {item.isVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                          <CheckCircle size={13} />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
                          <ShieldAlert size={13} />
                          Pending
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <IconButton
                          action="view"
                          onClick={() => handleView(item)}
                          title="View"
                          label={`View bank details for ${getEmployeeName(item.employeeId)}`}
                        >
                          <Eye size={17} />
                        </IconButton>

                        <IconButton
                          action="edit"
                          onClick={() => handleEdit(item)}
                          title="Edit"
                          label={`Edit bank details for ${getEmployeeName(item.employeeId)}`}
                        >
                          <Pencil size={17} />
                        </IconButton>

                        {!item.isVerified && (
                          <IconButton
                            onClick={() => handleVerify(item)}
                            title="Verify"
                            label={`Verify bank details for ${getEmployeeName(item.employeeId)}`}
                            className="h-9 w-9 rounded-lg text-green-600 hover:bg-green-50"
                          >
                            <ShieldCheck size={17} />
                          </IconButton>
                        )}

                        <IconButton
                          action="delete"
                          onClick={() => handleDeleteClick(item)}
                          title="Delete"
                          label={`Delete bank details for ${getEmployeeName(item.employeeId)}`}
                        >
                          <Trash2 size={17} />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
        </DataTable>

        <PaginationControls
          pagination={pagination}
          itemLabel="bank accounts"
          loading={loading}
          onPageChange={(nextPage) => {
            setPage(nextPage);
            void fetchBankDetails(nextPage);
          }}
        />
      </Card>

      {/* ADD / EDIT MODAL */}

      {showFormModal && (
        <div className="payroll-modal-backdrop fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-2xl rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <div>
                <h2 className="text-xl font-bold text-gray-800">
                  {isEditing ? "Edit Bank Details" : "Add Bank Details"}
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {isEditing
                    ? "Update the employee's bank information."
                    : "Enter the employee's bank information."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeFormModal}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2">
                {/* EMPLOYEE */}

                {!isEditing && (
                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Select Employee *
                    </label>

                    <Select
                      name="employeeId"
                      ariaLabel="Select employee for bank details"
                      value={formData.employeeId}
                      onChange={(employeeId) =>
                        setFormData((previous) => ({ ...previous, employeeId }))
                      }
                      required
                      options={[
                        { value: "", label: "Select Employee" },
                        ...employees.map((employee) => ({
                          value: employee._id,
                          label: `${getEmployeeName(employee)} - ${employee.employmentInfo?.employeeCode || ""}`,
                        })),
                      ]}
                    />
                  </div>
                )}

                {/* ACCOUNT HOLDER */}

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Account Holder Name *
                  </label>

                  <Input
                    type="text"
                    name="accountHolderName"
                    value={formData.accountHolderName}
                    onChange={handleInputChange}
                    required
                    placeholder="Enter account holder name"
                    className="w-full rounded-lg px-4 py-2.5"
                  />
                </div>

                {/* ACCOUNT NUMBER */}

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Account Number {!isEditing && "*"}
                  </label>

                  <Input
                    type="password"
                    name="accountNumber"
                    value={formData.accountNumber}
                    onChange={handleInputChange}
                    required={!isEditing}
                    autoComplete="new-password"
                    placeholder={
                      isEditing
                        ? "Enter new number to change"
                        : "Enter account number"
                    }
                    className="w-full rounded-lg px-4 py-2.5"
                  />

                  {isEditing && (
                    <p className="mt-1 text-xs text-gray-500">
                      Leave blank to keep the existing account number.
                    </p>
                  )}
                </div>

                {/* BANK NAME */}

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Bank Name *
                  </label>

                  <Input
                    type="text"
                    name="bankName"
                    value={formData.bankName}
                    onChange={handleInputChange}
                    required
                    placeholder="Enter bank name"
                    className="w-full rounded-lg px-4 py-2.5"
                  />
                </div>

                {/* BRANCH NAME */}

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Branch Name
                  </label>

                  <Input
                    type="text"
                    name="branchName"
                    value={formData.branchName}
                    onChange={handleInputChange}
                    placeholder="Enter branch name"
                    className="w-full rounded-lg px-4 py-2.5"
                  />
                </div>

                {/* IFSC */}

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    IFSC Code *
                  </label>

                  <Input
                    type="text"
                    name="ifscCode"
                    value={formData.ifscCode}
                    onChange={handleInputChange}
                    required
                    maxLength={11}
                    placeholder="Enter IFSC code"
                    className="w-full rounded-lg px-4 py-2.5 uppercase"
                  />
                </div>

                {/* ACCOUNT TYPE */}

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Account Type *
                  </label>

                  <Select
                    name="accountType"
                    ariaLabel="Account type"
                    value={formData.accountType}
                    onChange={(accountType) =>
                      setFormData((previous) => ({ ...previous, accountType }))
                    }
                    required
                    options={[
                      { value: "SAVINGS", label: "Savings" },
                      { value: "CURRENT", label: "Current" },
                    ]}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-200 px-6 py-4">
                <button
                  type="button"
                  onClick={closeFormModal}
                  className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <Save size={17} />
                  {isEditing ? "Update Details" : "Save Details"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW MODAL */}

      {showViewModal && selectedBankDetails && (
        <div className="payroll-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm sm:p-5">
          <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-600">
                  Employee Banking
                </p>
                <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                  Bank Details
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Account information and verification status
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowViewModal(false)}
                aria-label="Close bank details"
                className="rounded-full bg-slate-50 p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <EmployeeAvatar
                  employee={selectedBankDetails.employeeId}
                  name={getEmployeeName(selectedBankDetails.employeeId)}
                  className="h-11 w-11 rounded-xl text-sm shadow-sm"
                  fallbackClassName="bg-indigo-600 text-white"
                />

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {getEmployeeName(selectedBankDetails.employeeId)}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Employee ID: {selectedBankDetails.employeeId?.employmentInfo?.employeeCode || "-"}
                  </p>
                </div>
                <span className={`ml-auto shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${selectedBankDetails.isVerified ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                  {selectedBankDetails.isVerified ? "Verified" : "Pending"}
                </span>
              </div>

              <dl className="grid gap-3 sm:grid-cols-2">
                {[
                  ["Account Holder", selectedBankDetails.accountHolderName],
                  ["Account Number", selectedBankDetails.accountNumber],
                  ["Bank Name", selectedBankDetails.bankName],
                  ["Branch Name", selectedBankDetails.branchName || "-"],
                  ["IFSC Code", selectedBankDetails.ifscCode],
                  ["Account Type", selectedBankDetails.accountType],
                ].map(([label, value]) => (
                  <div key={label} className="min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-3">
                    <dt className="text-xs font-medium text-slate-500">{label}</dt>
                    <dd className="mt-1 break-words text-sm font-semibold text-slate-800">
                      {value || "-"}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="flex justify-end border-t border-slate-100 bg-white px-5 py-3 sm:px-6">
              <button
                type="button"
                onClick={() => setShowViewModal(false)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showDeleteModal && Boolean(selectedBankDetails)}
        title="Delete bank details?"
        description={
          selectedBankDetails && (
            <>
              Delete the bank details of{" "}
              <strong className="font-semibold text-slate-800">
                {selectedBankDetails.accountHolderName}
              </strong>
              ? This will soft-delete the record.
            </>
          )
        }
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedBankDetails(null);
        }}
        onConfirm={handleDelete}
        confirmLabel="Delete bank details"
      />

      {showDeleted && (
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-gray-800">
            Deleted Bank Details
          </h2>

          {deletedBankDetails.length === 0 ? (
            <p className="text-sm text-gray-500">
              No deleted bank details found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Bank Name</th>
                    <th className="px-4 py-3">Account Number</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {deletedBankDetails.map((item) => (
                    <tr key={item._id}>
                      <td className="px-4 py-3 text-sm">
                        <div className="flex items-center gap-2.5">
                          <EmployeeAvatar
                            employee={item.employeeId}
                            name={getEmployeeName(item.employeeId)}
                            className="h-8 w-8 rounded-full text-[10px]"
                          />
                          {getEmployeeName(item.employeeId)}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-sm">{item.bankName}</td>

                      <td className="px-4 py-3 text-sm">
                        {item.accountNumber}
                      </td>

                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleRestore(item._id)}
                          className="rounded-lg bg-green-100 px-3 py-2 text-sm font-semibold text-green-700 hover:bg-green-200"
                        >
                          Restore
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <PaginationControls
            pagination={deletedPagination}
            itemLabel="deleted bank accounts"
            onPageChange={(nextPage) => {
              setDeletedPage(nextPage);
              void fetchDeletedBankDetails(nextPage);
            }}
          />
        </div>
      )}
    </div>
  );
};

export default BankDetails;
