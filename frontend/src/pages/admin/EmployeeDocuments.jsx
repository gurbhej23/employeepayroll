import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FileText,
  Upload,
  Search,
  RefreshCw,
  Eye,
  Download,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  ShieldCheck,
  X,
  RotateCcw, 
  Plus,
  CalendarDays, 
  HardDrive,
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
  StatusBadge,
  Textarea,
  ToastNotice,
  PaginationControls,
} from "../../components/ui";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";
import EmployeeAvatar from "../../components/EmployeeAvatar";

const DOCUMENT_TYPES = [
  "AADHAAR",
  "PAN",
  "PASSPORT",
  "RESUME",
  "EDUCATIONAL_CERTIFICATE",
  "EXPERIENCE_LETTER",
  "OFFER_LETTER",
  "OTHER",
];

const initialForm = {
  employeeId: "",
  documentType: "AADHAAR",
  documentName: "",
  document: null,
};

const ActionButton = ({ icon, title, onClick, color, action }) => (
  <IconButton
    type="button"
    icon={icon}
    action={action}
    title={title}
    label={title}
    variant="ghost"
    onClick={onClick}
    className={`${action ? "" : "h-9 w-9 rounded-lg"} ${color || ""}`}
  />
);

const EmployeeDocuments = () => {
  const { accessToken } = useAuth();

  const [urlState, setUrlState] = useUrlQueryState({
    page: 1,
    deletedPage: 1,
    deleted: false,
    search: "",
    type: "ALL",
    status: "ALL",
  });
  const { page, deletedPage, search } = urlState;
  const showDeleted = urlState.deleted;
  const typeFilter = urlState.type;
  const statusFilter = urlState.status;
  const setPage = (value) => setUrlState("page", value);
  const setDeletedPage = (value) => setUrlState("deletedPage", value);
  const setShowDeleted = (value) => setUrlState("deleted", value);
  const setSearch = (value) => setUrlState({ search: value, page: 1 });
  const setTypeFilter = (value) => setUrlState({ type: value, page: 1 });
  const setStatusFilter = (value) => setUrlState({ status: value, page: 1 });

  const [documents, setDocuments] = useState([]);
  const [deletedDocuments, setDeletedDocuments] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, limit: 10, totalItems: 0, totalPages: 0 });
  const [deletedPagination, setDeletedPagination] = useState({ currentPage: 1, limit: 10, totalItems: 0, totalPages: 0 });
  const [employees, setEmployees] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [showUpload, setShowUpload] = useState(false);
  const [showView, setShowView] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const [selectedDocument, setSelectedDocument] = useState(null);
  const [rejectRemarks, setRejectRemarks] = useState("");
  const [formData, setFormData] = useState(initialForm);

  const [notification, setNotification] = useState(null);

  const headers = useMemo(
    () => ({
      Authorization: `Bearer ${accessToken}`,
    }),
    [accessToken],
  );

  const showMessage = useCallback((message, type = "success") => {
    setNotification({ message, type });
    window.setTimeout(() => setNotification(null), 3000);
  }, []);

  // Employee name
  const employeeName = (employee) => {
    const info = employee?.personalInfo;

    if (!info) return "Unknown Employee";

    return [info.firstName, info.middleName, info.lastName]
      .filter(Boolean)
      .join(" ");
  };

  // Employee code
  const getEmployeeCode = (employee) =>
    employee?.employmentInfo?.employeeCode || "N/A";

  // Fetch active documents
  const fetchDocuments = useCallback(async (requestedPage = page) => {
    try {
      setLoading(true);

      const response = await api.get("/employee-documents", {
        headers,
        params: { page: requestedPage, limit: 10, view: "list" },
      });

      setDocuments(response.data.documents || []);
      setPagination(response.data.pagination || { currentPage: requestedPage, limit: 10, totalItems: response.data.count || 0, totalPages: Math.ceil((response.data.count || 0) / 10) });
    } catch (error) {
      console.error(error);
      showMessage(
        error.response?.data?.message || "Failed to fetch documents",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [headers, showMessage, page]);

  // Fetch deleted documents
  const fetchDeletedDocuments = useCallback(async (requestedPage = deletedPage) => {
    try {
      setLoading(true);

      const response = await api.get("/employee-documents/deleted", {
        headers,
        params: { page: requestedPage, limit: 10, view: "list" },
      });

      setDeletedDocuments(response.data.documents || []);
      setDeletedPagination(response.data.pagination || { currentPage: requestedPage, limit: 10, totalItems: response.data.count || 0, totalPages: Math.ceil((response.data.count || 0) / 10) });
    } catch (error) {
      console.error(error);
      showMessage(
        error.response?.data?.message || "Failed to fetch deleted documents",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [headers, showMessage, deletedPage]);

  useEffect(() => {
    if (!accessToken) return;

    let active = true;

    api
      .get("/employee-documents", { headers, params: { page, limit: 10 } })
      .then((response) => {
        if (active) {
          setDocuments(response.data.documents || []);
          setPagination(response.data.pagination || { currentPage: page, limit: 10, totalItems: response.data.count || 0, totalPages: Math.ceil((response.data.count || 0) / 10) });
        }
      })
      .catch((error) => {
        if (!active) return;
        console.error(error);
        showMessage(
          error.response?.data?.message || "Failed to fetch documents",
          "error",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    api
      .get("/employees", { headers, params: { page: 1, limit: 100 } })
      .then((response) => {
        if (active) setEmployees(response.data.employees || response.data.data || []);
      })
      .catch((error) => {
        if (!active) return;
        console.error(error);
        showMessage("Failed to fetch employees", "error");
      });

    return () => {
      active = false;
    };
  }, [accessToken, headers, showMessage, page]);

  useEffect(() => {
    if (!showDeleted || !accessToken) return;

    let active = true;

    api
      .get("/employee-documents/deleted", { headers, params: { page: deletedPage, limit: 10 } })
      .then((response) => {
        if (active) {
          setDeletedDocuments(response.data.documents || []);
          setDeletedPagination(response.data.pagination || { currentPage: deletedPage, limit: 10, totalItems: response.data.count || 0, totalPages: Math.ceil((response.data.count || 0) / 10) });
        }
      })
      .catch((error) => {
        if (!active) return;
        console.error(error);
        showMessage(
          error.response?.data?.message || "Failed to fetch deleted documents",
          "error",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [showDeleted, accessToken, headers, showMessage, deletedPage]);

  // Statistics
  const stats = useMemo(
    () => ({
      total: documents.length,
      pending: documents.filter((doc) => doc.verificationStatus === "PENDING")
        .length,
      verified: documents.filter((doc) => doc.verificationStatus === "VERIFIED")
        .length,
      rejected: documents.filter((doc) => doc.verificationStatus === "REJECTED")
        .length,
    }),
    [documents],
  );

  // Search and filters
  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const name = employeeName(doc.employeeId).toLowerCase();
      const code = getEmployeeCode(doc.employeeId).toLowerCase();
      const query = search.toLowerCase();

      const matchesSearch =
        name.includes(query) ||
        code.includes(query) ||
        doc.documentName?.toLowerCase().includes(query) ||
        doc.fileName?.toLowerCase().includes(query);

      const matchesType =
        typeFilter === "ALL" || doc.documentType === typeFilter;

      const matchesStatus =
        statusFilter === "ALL" || doc.verificationStatus === statusFilter;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [documents, search, typeFilter, statusFilter]);

  const displayDocuments = showDeleted ? deletedDocuments : filteredDocuments;

  // Upload document
  const handleUpload = async (e) => {
    e.preventDefault();

    if (
      !formData.employeeId ||
      !formData.documentName.trim() ||
      !formData.document
    ) {
      showMessage("Please complete all required fields", "error");
      return;
    }

    if (formData.document.size > 5 * 1024 * 1024) {
      showMessage("File size must not exceed 5 MB", "error");
      return;
    }

    try {
      setSubmitting(true);

      const data = new FormData();

      data.append("employeeId", formData.employeeId);
      data.append("documentType", formData.documentType);
      data.append("documentName", formData.documentName.trim());
      data.append("document", formData.document);

      await api.post("/employee-documents", data, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      showMessage("Document uploaded successfully");

      setShowUpload(false);
      setFormData(initialForm);

      await fetchDocuments();
    } catch (error) {
      console.error(error);
      showMessage(
        error.response?.data?.message || "Document upload failed",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Verify or reject
  const handleVerification = async (id, status, remarks = "") => {
    try {
      await api.patch(
        `/employee-documents/${id}/verify`,
        {
          verificationStatus: status,
          remarks,
        },
        { headers },
      );

      showMessage(`Document ${status.toLowerCase()} successfully`);

      setShowReject(false);
      setRejectRemarks("");
      setSelectedDocument(null);

      await fetchDocuments();
    } catch (error) {
      showMessage(
        error.response?.data?.message || "Verification failed",
        "error",
      );
    }
  };

  // Delete document
  const handleDelete = async () => {
    if (!selectedDocument) return;

    try {
      await api.delete(`/employee-documents/${selectedDocument._id}`, {
        headers,
      });

      showMessage("Document deleted successfully");

      setShowDelete(false);
      setSelectedDocument(null);

      await fetchDocuments();
    } catch (error) {
      showMessage(error.response?.data?.message || "Delete failed", "error");
    }
  };

  // Restore document
  const handleRestore = async (id) => {
    try {
      await api.patch(`/employee-documents/${id}/restore`, {}, { headers });

      showMessage("Document restored successfully");

      await Promise.all([fetchDocuments(), fetchDeletedDocuments()]);
    } catch (error) {
      showMessage(error.response?.data?.message || "Restore failed", "error");
    }
  };

  // View and download document
  const openDocument = async (doc, download = false) => {
    try {
      const response = await api.get(
        `/employee-documents/${doc._id}/file${
          download ? "?download=true" : ""
        }`,
        {
          headers,
          responseType: "blob",
        },
      );

      const blobUrl = URL.createObjectURL(response.data);

      if (download) {
        const link = window.document.createElement("a");

        link.href = blobUrl;
        link.download = doc.fileName || "employee-document";

        window.document.body.appendChild(link);
        link.click();
        link.remove();
      } else {
        const newWindow = window.open(blobUrl, "_blank");

        if (!newWindow) {
          showMessage("Please allow popups to view documents", "error");
        }
      }

      window.setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
      }, 60000);
    } catch (error) {
      console.error(error);
      showMessage("Unable to open document", "error");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50  space-y-7">
      {/* Notification */}
      <ToastNotice
        message={notification?.message}
        type={notification?.type}
        onClose={() => setNotification(null)}
      />

      <PageHeader
        eyebrow="People & Records"
        title={showDeleted ? "Deleted Employee Documents" : "Employee Documents"}
        description="Manage employee records, review documents and track verification."
        icon={FileText}
        actions={
          <>
            <PageHeaderAction
              icon={showDeleted ? FileText : Trash2}
              onClick={() => {
                if (!showDeleted) setLoading(true);
                setShowDeleted((previous) => !previous);
                setSearch("");
              }}
            >
              {showDeleted ? "Active Documents" : "Deleted Documents"}
            </PageHeaderAction>
            {!showDeleted && (
              <PageHeaderAction
                icon={Plus}
                variant="primary"
                onClick={() => setShowUpload(true)}
              >
                Upload Document
              </PageHeaderAction>
            )}
          </>
        }
      />

      {/* Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Documents"
          value={stats.total}
          icon={FileText}
          color="bg-blue-50 text-blue-600"
          description="All active records"
        />

        <StatCard
          title="Pending Review"
          value={stats.pending}
          icon={Clock}
          color="bg-amber-50 text-amber-600"
          description="Awaiting verification"
        />

        <StatCard
          title="Verified Documents"
          value={stats.verified}
          icon={ShieldCheck}
          color="bg-emerald-50 text-emerald-600"
          description="Successfully approved"
        />

        <StatCard
          title="Rejected Documents"
          value={stats.rejected}
          icon={XCircle}
          color="bg-red-50 text-red-600"
          description="Require correction"
        />
      </div>

      {/* Main Content */}
      <Card className="overflow-hidden">
        {/* Table Heading */}
        <div className="p-5 md:p-6 border-b border-slate-200">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                {showDeleted ? "Deleted Documents" : "Document Records"}
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                {showDeleted
                  ? "Manage previously deleted employee documents."
                  : "View and manage all uploaded employee documents."}
              </p>
            </div>

            <div className="flex items-center gap-2 text-sm text-slate-500">
              <FileText size={17} />
              <span className="font-semibold text-slate-800">
                {displayDocuments.length}
              </span>
              Records
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        {!showDeleted && (
          <div className="p-4 md:p-5 bg-slate-50/70 border-b border-slate-200">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="relative xl:col-span-2">
                <Search
                  size={18}
                  className="absolute left-3 top-3 text-slate-400"
                />

                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search employee, employee code or document..."
                  className="w-full rounded-lg py-2.5 pl-10 pr-4"
                />
              </div>

              <Select
                ariaLabel="Filter employee documents by type"
                value={typeFilter}
                onChange={setTypeFilter}
                className="w-full"
                options={[
                  { value: "ALL", label: "All Document Types" },
                  ...DOCUMENT_TYPES.map((type) => ({
                    value: type,
                    label: type.replaceAll("_", " "),
                  })),
                ]}
              />

              <Select
                ariaLabel="Filter employee documents by status"
                value={statusFilter}
                onChange={setStatusFilter}
                className="w-full"
                options={[
                  { value: "ALL", label: "All Statuses" },
                  { value: "PENDING", label: "Pending" },
                  { value: "VERIFIED", label: "Verified" },
                  { value: "REJECTED", label: "Rejected" },
                ]}
              />
            </div>
          </div>
        )}

        {/* Table */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center">
            <RefreshCw className="animate-spin text-blue-600 mb-3" size={30} />
            <p className="text-sm text-slate-500">Loading documents...</p>
          </div>
        ) : displayDocuments.length === 0 ? (
          <div className="py-20 text-center">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
              <FileText size={30} className="text-slate-400" />
            </div>

            <h3 className="text-lg font-semibold text-slate-700">
              No documents found
            </h3>

            <p className="text-sm text-slate-500 mt-2">
              {showDeleted
                ? "There are no deleted documents."
                : "Try changing your search or upload a new document."}
            </p>
          </div>
        ) : (
          <DataTable minWidth="min-w-[950px]" className="text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-5 py-4 text-left font-semibold">
                    DOCUMENT
                  </th>

                  <th className="px-5 py-4 text-left font-semibold">
                    EMPLOYEE
                  </th>

                  <th className="px-5 py-4 text-left font-semibold">TYPE</th>

                  <th className="px-5 py-4 text-left font-semibold">STATUS</th>

                  <th className="px-5 py-4 text-left font-semibold">
                    UPLOADED
                  </th>

                  <th className="px-5 py-4 text-center font-semibold">
                    ACTIONS
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {displayDocuments.map((doc) => (
                  <tr
                    key={doc._id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    {/* Document */}
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-3"> 
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 truncate max-w-[210px]">
                            {doc.documentName}
                          </p>

                          <p className="text-xs text-slate-400 mt-1 truncate max-w-[210px]">
                            {doc.fileName}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Employee */}
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2.5">
                        <EmployeeAvatar
                          employee={doc.employeeId}
                          name={employeeName(doc.employeeId)}
                          className="h-9 w-9 rounded-full text-xs"
                        />
                        <div>
                          <p className="font-medium text-slate-800">
                            {employeeName(doc.employeeId)}
                          </p>

                          <p className="text-xs text-slate-400 mt-1">
                            {getEmployeeCode(doc.employeeId)}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Type */}
                    <td className="px-5 py-4">
                      <span className="text-slate-600 font-medium">
                        {doc.documentType?.replaceAll("_", " ")}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="px-5 py-4">
                      <StatusBadge
                        status={doc.verificationStatus}
                        indicator="icon"
                      />
                    </td>

                    {/* Date */}
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2 text-slate-500">
                        <CalendarDays size={15} />

                        {doc.createdAt
                          ? new Date(doc.createdAt).toLocaleDateString()
                          : "N/A"}
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-1.5">
                        {showDeleted ? (
                          <ActionButton
                            icon={RotateCcw}
                            title="Restore document"
                            onClick={() => handleRestore(doc._id)}
                            color="text-emerald-600 hover:bg-emerald-50"
                          />
                        ) : (
                          <>
                            <ActionButton
                              icon={Eye}
                              action="view"
                              title="View details"
                              onClick={() => {
                                setSelectedDocument(doc);
                                setShowView(true);
                              }}
                              color="text-blue-600 hover:bg-blue-50"
                            />

                            <ActionButton
                              icon={FileText}
                              action="view"
                              title="Preview document"
                              onClick={() => openDocument(doc)}
                            />

                            <ActionButton
                              icon={Download}
                              title="Download document"
                              onClick={() => openDocument(doc, true)}
                              color="text-slate-600 hover:bg-slate-100"
                            />

                            {doc.verificationStatus === "PENDING" && (
                              <>
                                <ActionButton
                                  icon={CheckCircle}
                                  title="Verify document"
                                  onClick={() =>
                                    handleVerification(doc._id, "VERIFIED")
                                  }
                                  color="text-emerald-600 hover:bg-emerald-50"
                                />

                                <ActionButton
                                  icon={XCircle}
                                  title="Reject document"
                                  onClick={() => {
                                    setSelectedDocument(doc);
                                    setRejectRemarks("");
                                    setShowReject(true);
                                  }}
                                  color="text-red-600 hover:bg-red-50"
                                />
                              </>
                            )}

                            <ActionButton
                              icon={Trash2}
                              action="delete"
                              title="Delete document"
                              onClick={() => {
                                setSelectedDocument(doc);
                                setShowDelete(true);
                              }}
                              color="text-red-600 hover:bg-red-50"
                            />
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
          </DataTable>
        )}

        {!loading && (
          <PaginationControls
            pagination={showDeleted ? deletedPagination : pagination}
            itemLabel={showDeleted ? "deleted documents" : "documents"}
            loading={loading}
            onPageChange={(nextPage) => showDeleted
              ? setDeletedPage(nextPage)
              : setPage(nextPage)}
          />
        )}

        {/* Table Footer */}
        {!loading && displayDocuments.length > 0 && (
          <div className="px-5 py-4 border-t border-slate-200 bg-slate-50 flex justify-between items-center">
            <p className="text-xs text-slate-500">
              Showing {displayDocuments.length} records on this page
            </p>

            <Button
              variant="ghost"
              size="sm"
              onClick={showDeleted ? fetchDeletedDocuments : fetchDocuments}
            >
              <RefreshCw size={15} />
              Refresh
            </Button>
          </div>
        )}
      </Card>

      {/* Upload Modal */}
      {showUpload && (
        <div className="payroll-modal-backdrop fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
                  <Upload size={21} />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Upload Document
                  </h2>

                  <p className="text-xs text-slate-500 mt-1">
                    Add a document to an employee profile
                  </p>
                </div>
              </div>

              <IconButton
                onClick={() => setShowUpload(false)}
                label="Close upload document"
                icon={X}
                className="!h-9 !w-9 text-slate-500"
              />
            </div>

            <form onSubmit={handleUpload} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Select Employee *
                </label>

                <Select
                  ariaLabel="Select an employee to upload a document for"
                  required
                  value={formData.employeeId}
                  onChange={(employeeId) =>
                    setFormData((previous) => ({ ...previous, employeeId }))
                  }
                  options={[
                    { value: "", label: "Choose an employee" },
                    ...employees.map((employee) => ({
                      value: employee._id,
                      label: `${employeeName(employee)} (${getEmployeeCode(employee)})`,
                    })),
                  ]}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Document Type *
                </label>

                <Select
                  ariaLabel="Select document type"
                  value={formData.documentType}
                  onChange={(documentType) =>
                    setFormData((previous) => ({ ...previous, documentType }))
                  }
                  options={DOCUMENT_TYPES.map((type) => ({
                    value: type,
                    label: type.replaceAll("_", " "),
                  }))}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Document Name *
                </label>

                <Input
                  required
                  value={formData.documentName}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      documentName: e.target.value,
                    })
                  }
                  placeholder="Enter document name"
                  className="w-full rounded-lg px-4 py-3"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Upload File *
                </label>

                <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-blue-400 transition-colors">
                  <HardDrive
                    size={30}
                    className="mx-auto text-slate-400 mb-3"
                  />

                  <input
                    required
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        document: e.target.files?.[0] || null,
                      })
                    }
                    className="w-full text-sm text-slate-600"
                  />

                  <p className="text-xs text-slate-400 mt-3">
                    PDF, JPG, JPEG or PNG. Maximum size 5 MB.
                  </p>

                  {formData.document && (
                    <p className="text-sm text-blue-600 font-medium mt-3">
                      Selected: {formData.document.name}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  onClick={() => setShowUpload(false)}
                  variant="secondary"
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  icon={Upload}
                  loading={submitting}
                >
                  {submitting ? "Uploading..." : "Upload Document"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Details Modal */}
      {showView && selectedDocument && (
        <div className="payroll-modal-backdrop fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/55 p-3 backdrop-blur-sm sm:p-5">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="employee-document-details-title"
            aria-describedby="employee-document-details-description"
            className="my-auto flex max-h-[min(92vh,880px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-7 sm:py-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                  <FileText size={21} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-600">
                    Employee document
                  </p>
                  <h2
                    id="employee-document-details-title"
                    className="mt-0.5 text-lg font-bold tracking-tight text-slate-900 sm:text-xl"
                  >
                    Document Details
                  </h2>
                  <p
                    id="employee-document-details-description"
                    className="mt-0.5 text-xs text-slate-500 sm:text-sm"
                  >
                    Document information and verification
                  </p>
                </div>
              </div>

              <IconButton
                type="button"
                aria-label="Close document details"
                onClick={() => setShowView(false)}
                label="Close document details"
                icon={X}
                className="!h-9 !w-9 shrink-0 text-slate-500 hover:text-slate-800"
              />
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
              <div className="flex min-w-0 items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm sm:h-12 sm:w-12">
                  <FileText size={25} />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900 sm:text-base">
                    {selectedDocument.documentName || "Untitled document"}
                  </p>
                  <p className="mt-1 truncate text-xs text-slate-500">
                    {selectedDocument.fileName || "Uploaded file"}
                  </p>
                </div>
              </div>

              <div className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
                <EmployeeAvatar
                  employee={selectedDocument.employeeId}
                  name={employeeName(selectedDocument.employeeId)}
                  className="h-10 w-10 rounded-full text-xs"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {employeeName(selectedDocument.employeeId)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Employee code: {getEmployeeCode(selectedDocument.employeeId)}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  [
                    "Document Type",
                    selectedDocument.documentType?.replaceAll("_", " "),
                  ],
                  ["File Type", selectedDocument.fileType],
                  [
                    "File Size",
                    selectedDocument.fileSize != null &&
                    Number.isFinite(Number(selectedDocument.fileSize))
                      ? `${(Number(selectedDocument.fileSize) / 1024).toFixed(2)} KB`
                      : "N/A",
                  ],
                  [
                    "Uploaded Date",
                    selectedDocument.createdAt
                      ? new Date(selectedDocument.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })
                      : "N/A",
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-3"
                  >
                    <dt className="text-xs font-medium text-slate-500">{label}</dt>
                    <dd className="mt-1 break-words text-sm font-semibold text-slate-800 tabular-nums">
                      {value || "N/A"}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3">
                <span className="text-xs font-semibold text-slate-600">
                  Verification Status
                </span>
                <StatusBadge
                  status={selectedDocument.verificationStatus}
                  indicator="icon"
                />
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Remarks
                </p>
                <p className="min-h-14 whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm leading-6 text-slate-700">
                  {selectedDocument.remarks || "No remarks available"}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-slate-100 bg-white px-5 py-3 sm:flex-row sm:justify-end sm:px-6">
              <Button
                type="button"
                onClick={() => setShowView(false)}
                variant="secondary"
              >
                Close
              </Button>

              <Button
                type="button"
                onClick={() => openDocument(selectedDocument, true)}
                icon={Download}
              >
                Download
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showReject && selectedDocument && (
        <div className="payroll-modal-backdrop fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="p-5 border-b flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-red-50 text-red-600">
                  <XCircle size={21} />
                </div>

                <h2 className="font-bold text-slate-800">Reject Document</h2>
              </div>

              <IconButton
                onClick={() => setShowReject(false)}
                label="Close rejection dialog"
                icon={X}
              />
            </div>

            <div className="p-5 space-y-4">
              <p className="text-sm text-slate-600">
                Provide a reason for rejecting this document. The remarks will
                be saved in the document record.
              </p>

              <Textarea
                value={rejectRemarks}
                onChange={(e) => setRejectRemarks(e.target.value)}
                rows={4}
                placeholder="Enter rejection reason..."
                className="min-h-28 rounded-lg focus:border-red-400 focus:ring-rose-100"
              />

              <div className="flex justify-end gap-3">
                <Button
                  onClick={() => setShowReject(false)}
                  variant="secondary"
                >
                  Cancel
                </Button>

                <Button
                  disabled={!rejectRemarks.trim()}
                  onClick={() =>
                    handleVerification(
                      selectedDocument._id,
                      "REJECTED",
                      rejectRemarks,
                    )
                  }
                  variant="danger"
                >
                  Confirm Rejection
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showDelete && Boolean(selectedDocument)}
        title="Delete document?"
        description={
          selectedDocument && (
            <>
              Delete{" "}
              <strong className="font-semibold text-slate-800">
                {selectedDocument.documentName}
              </strong>
              ? You can restore it later from deleted documents.
            </>
          )
        }
        onClose={() => {
          setShowDelete(false);
          setSelectedDocument(null);
        }}
        onConfirm={handleDelete}
        confirmLabel="Delete document"
      />
    </div>
  );
};

export default EmployeeDocuments;
