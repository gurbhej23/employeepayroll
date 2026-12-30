import { useCallback, useEffect, useState } from "react";
import {
  FileText,
  Upload,
  Search,
  RefreshCw,
  Eye,
  Download,
  X,
  CheckCircle,
  Clock,
  XCircle,
  File,
  ShieldCheck,
  Plus,
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import useUrlQueryState from "../../hooks/useUrlQueryState";
import { IconButton, Select, StatCard, PaginationControls } from "../../components/ui";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";

const documentTypes = [
  "AADHAAR",
  "PAN",
  "PASSPORT",
  "RESUME",
  "EDUCATIONAL_CERTIFICATE",
  "EXPERIENCE_LETTER",
  "OFFER_LETTER",
  "OTHER",
];

const statusOptions = [
  { value: "ALL", label: "All statuses" },
  { value: "PENDING", label: "Pending review" },
  { value: "VERIFIED", label: "Verified" },
  { value: "REJECTED", label: "Rejected" },
];

const initialForm = {
  documentType: "AADHAAR",
  documentName: "",
  document: null,
};

const formatType = (value = "") =>
  value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

const typeOptions = [
  { value: "ALL", label: "All document types" },
  ...documentTypes.map((type) => ({ value: type, label: formatType(type) })),
];

const formatDate = (date) => {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const MyDocuments = () => {
  const { accessToken } = useAuth();

  const [urlState, setUrlState] = useUrlQueryState({
    page: 1,
    search: "",
    status: "ALL",
    type: "ALL",
  });
  const { page, search } = urlState;
  const statusFilter = urlState.status;
  const typeFilter = urlState.type;
  const setPage = (value) => setUrlState("page", value);
  const setSearch = (value) => setUrlState({ search: value, page: 1 });
  const setStatusFilter = (value) => setUrlState({ status: value, page: 1 });
  const setTypeFilter = (value) => setUrlState({ type: value, page: 1 });

  const [documents, setDocuments] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, limit: 10, totalItems: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [showUpload, setShowUpload] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [form, setForm] = useState(initialForm);

  const [toast, setToast] = useState(null);

  const authHeaders = {
    Authorization: `Bearer ${accessToken}`,
  };

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const fetchDocuments = useCallback(async () => {
    try {
      setLoading(true);

      const response = await api.get("/employee-documents/my", {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: { page, limit: 10, view: "list" },
      });

      setDocuments(response.data.documents || []);
      setPagination(response.data.pagination || {
        currentPage: page,
        limit: 10,
        totalItems: response.data.count || 0,
        totalPages: Math.ceil((response.data.count || 0) / 10),
      });
    } catch (error) {
      showToast(
        error.response?.data?.message || "Failed to load documents",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken, showToast, page]);

  useEffect(() => {
    if (!accessToken) return undefined;

    let isActive = true;
    Promise.resolve().then(() => {
      if (isActive) void fetchDocuments();
    });

    return () => {
      isActive = false;
    };
  }, [accessToken, fetchDocuments]);

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!form.documentName.trim()) {
      showToast("Please enter document name", "error");
      return;
    }

    if (!form.document) {
      showToast("Please select a document file", "error");
      return;
    }

    const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];

    if (!allowedTypes.includes(form.document.type)) {
      showToast("Only PDF, JPG and PNG files are allowed", "error");
      return;
    }

    if (form.document.size > 5 * 1024 * 1024) {
      showToast("File size must be less than 5 MB", "error");
      return;
    }

    try {
      setUploading(true);

      const formData = new FormData();
      formData.append("documentType", form.documentType);
      formData.append("documentName", form.documentName.trim());
      formData.append("document", form.document);

      await api.post("/employee-documents/my", formData, {
        headers: {
          ...authHeaders,
          "Content-Type": undefined,
        },
      });

      showToast("Document uploaded successfully");
      setShowUpload(false);
      setForm(initialForm);
      await fetchDocuments();
    } catch (error) {
      showToast(
        error.response?.data?.message || "Document upload failed",
        "error",
      );
    } finally {
      setUploading(false);
    }
  };

  const openDocument = async (doc, download = false) => {
    try {
      const response = await api.get(`/employee-documents/my/${doc._id}/file`, {
        headers: authHeaders,
        responseType: "blob",
      });

      const blobUrl = URL.createObjectURL(response.data);

      if (download) {
        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = doc.fileName || `${doc.documentName}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      } else {
        window.open(blobUrl, "_blank", "noopener,noreferrer");
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
      }
    } catch (error) {
      showToast(
        error.response?.data?.message || "Unable to open document",
        "error",
      );
    }
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case "VERIFIED":
        return "bg-green-50 text-green-700 border-green-200";
      case "REJECTED":
        return "bg-red-50 text-red-700 border-red-200";
      default:
        return "bg-amber-50 text-amber-700 border-amber-200";
    }
  };

  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch =
      doc.documentName?.toLowerCase().includes(search.toLowerCase()) ||
      doc.documentType?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "ALL" || doc.verificationStatus === statusFilter;

    const matchesType = typeFilter === "ALL" || doc.documentType === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  const verifiedCount = documents.filter(
    (doc) => doc.verificationStatus === "VERIFIED",
  ).length;

  const pendingCount = documents.filter(
    (doc) => doc.verificationStatus === "PENDING",
  ).length;

  const rejectedCount = documents.filter(
    (doc) => doc.verificationStatus === "REJECTED",
  ).length;

  return (
    <div className="space-y-7 pb-3">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed right-5 top-5 z-[100] flex items-center gap-3 rounded-xl px-5 py-4 text-sm font-medium text-white shadow-xl ${
            toast.type === "error" ? "bg-red-600" : "bg-emerald-600"
          }`}
        >
          {toast.type === "error" ? (
            <XCircle size={20} />
          ) : (
            <CheckCircle size={20} />
          )}
          {toast.message}
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToast(null)}
            className="cursor-pointer rounded-md p-1 transition hover:bg-white/15"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Header */}
      <PageHeader
        eyebrow="Employee Self Service"
        title="My Documents"
        description="Securely upload and manage your employment documents, track verification progress, and keep your records organized in one place."
        icon={ShieldCheck}
        className="min-h-[220px"
        actions={
          <>
            <PageHeaderAction
              icon={RefreshCw}
              loading={loading}
              onClick={fetchDocuments}
              aria-label="Refresh documents"
              className="cursor-pointer"
            >
              Refresh
            </PageHeaderAction>
            <PageHeaderAction
              icon={Plus}
              variant="primary"
              onClick={() => setShowUpload(true)}
              className="cursor-pointer"
            >
              Upload Document
            </PageHeaderAction>
          </>
        }
      />

      {/* Stats */}
      <section aria-labelledby="documents-overview-title">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 id="documents-overview-title" className="text-lg font-bold text-slate-900">
              Document Overview
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              A quick view of your submitted documents and review progress.
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
            Personal Summary
          </span>
        </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Documents"
          value={documents.length}
          description="All submitted files"
          icon={FileText}
          color="indigo"
          loading={loading}
        />
        <StatCard
          title="Verified"
          value={verifiedCount}
          description="Approved by your team"
          icon={CheckCircle}
          color="green"
          loading={loading}
        />
        <StatCard
          title="Pending Review"
          value={pendingCount}
          description="Waiting for review"
          icon={Clock}
          color="amber"
          loading={loading}
        />
        <StatCard
          title="Rejected"
          value={rejectedCount}
          description="Needs your attention"
          icon={XCircle}
          color="red"
          loading={loading}
        />
      </div>
      </section>

      {/* Upload information */}
      <section className="flex flex-col gap-4 rounded-2xl border border-indigo-100 bg-linear-to-r from-indigo-50 via-white to-sky-50 p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-indigo-100 bg-white text-indigo-600 shadow-sm">
          <ShieldCheck size={23} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-slate-900">
            Keep your documents up to date
          </h3>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
            Upload a clear, valid file. Your submission remains pending until the HR/Admin team reviews it.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowUpload(true)}
          className="inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2 text-sm font-semibold text-indigo-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-100"
        >
          <Upload size={16} />
          Add a document
        </button>
      </section>

      {/* Documents section */}
      <section className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <FileText size={19} />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-slate-900">Document Library</h2>
              <p className="mt-0.5 text-xs text-slate-500">Your uploaded files and their review status.</p>
            </div>
          </div>
          <span className="w-fit shrink-0 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 tabular-nums">
            {filteredDocuments.length} {filteredDocuments.length === 1 ? "document" : "documents"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 border-b border-slate-100 bg-slate-50/50 p-5 sm:grid-cols-[minmax(220px,1.5fr)_minmax(170px,1fr)_minmax(190px,1.1fr)] sm:p-6">
          <label className="min-w-0">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">Search documents</span>
            <span className="relative block">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={17}
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name or type..."
                aria-label="Search documents by name or type"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              />
            </span>
          </label>

          <label className="min-w-0">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">Review status</span>
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              options={statusOptions}
              ariaLabel="Filter documents by review status"
            />
          </label>

          <label className="min-w-0">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">Document type</span>
            <Select
              value={typeFilter}
              onChange={setTypeFilter}
              options={typeOptions}
              ariaLabel="Filter documents by type"
            />
          </label>
        </div>

        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-5 py-16 text-slate-500">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <RefreshCw className="animate-spin" size={22} />
            </div>
            <span className="text-sm font-medium">Loading your documents...</span>
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-5 py-16 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-400">
              <FileText size={27} />
            </div>
            <h3 className="font-semibold text-slate-800">No documents found</h3>
            <p className="mt-1 max-w-sm text-sm leading-5 text-slate-500">
              Upload your first document or adjust the search and filters to find a file.
            </p>
            <button
              type="button"
              onClick={() => {
                if (documents.length === 0) setShowUpload(true);
                else {
                  setSearch("");
                  setStatusFilter("ALL");
                  setTypeFilter("ALL");
                }
              }}
              className="mt-5 inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-200"
            >
              {documents.length === 0 ? "Upload your first document" : "Clear filters"}
            </button>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px]">
                <thead className="bg-slate-50 text-center text-[11px] uppercase tracking-[0.12em] text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Document</th>
                    <th className="px-5 py-3.5 font-semibold">Type</th>
                    <th className="px-5 py-3.5 font-semibold">Uploaded</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredDocuments.map((doc) => (
                    <tr key={doc._id} className="transition hover:bg-slate-50">
                      <td className="px-5 py-4 text-center">
                        <div className="mx-auto flex max-w-sm items-center justify-center gap-3 text-left">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                            <File size={19} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-800">
                              {doc.documentName}
                            </p>
                            <p className="mt-1 truncate text-xs text-slate-400">
                              {doc.fileName || "Uploaded file"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-center text-sm text-slate-600">
                        {formatType(doc.documentType)}
                      </td>

                      <td className="px-5 py-4 text-center text-sm text-slate-600 tabular-nums">
                        {formatDate(doc.createdAt)}
                      </td>

                      <td className="px-5 py-4 text-center">
                        <StatusBadge
                          status={doc.verificationStatus}
                          getStyle={getStatusStyle}
                        />
                      </td>

                      <td className="px-5 py-4 text-center">
                        <div className="flex justify-center gap-2">
                          <IconButton
                            type="button"
                            action="view"
                            onClick={() => {
                              setSelectedDocument(doc);
                              openDocument(doc);
                            }}
                            title="View document"
                            label={`View ${doc.documentName}`}
                            icon={Eye}
                          />

                          <button
                            type="button"
                            onClick={() => openDocument(doc, true)}
                            title="Download document"
                            aria-label={`Download ${doc.documentName}`}
                            className="cursor-pointer rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-100"
                          >
                            <Download size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="grid gap-3 p-4 md:hidden">
              {filteredDocuments.map((doc) => (
                <div
                  key={doc._id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 hover:shadow-md"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                        <File size={19} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800">
                          {doc.documentName}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {formatType(doc.documentType)}
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      status={doc.verificationStatus}
                      getStyle={getStatusStyle}
                    />
                  </div>

                  <p className="border-t border-slate-100 pt-3 text-xs text-slate-500 tabular-nums">
                    Uploaded: {formatDate(doc.createdAt)}
                  </p>

                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => openDocument(doc)}
                      className="flex flex-1 items-center justify-center gap-2 rounded-lg p-2 transition text-blue-600 hover:bg-blue-50"
                    >
                      <Eye size={16} /> View
                    </button>
                    <button
                      type="button"
                      onClick={() => openDocument(doc, true)}
                      className="flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-100 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
                    >
                      <Download size={16} /> Download
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="border-t border-slate-100 bg-slate-50/40 px-5 py-3.5 text-xs text-slate-500 sm:px-6">
          Showing <span className="font-semibold text-slate-700 tabular-nums">{filteredDocuments.length}</span> of <span className="font-semibold text-slate-700 tabular-nums">{documents.length}</span> documents
        </div>
        <PaginationControls
          pagination={pagination}
          itemLabel="documents"
          loading={loading}
          onPageChange={setPage}
        />
      </section>

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-auto max-h-[min(90vh,880px)] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/70 bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-6 py-5 backdrop-blur">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-slate-900">
                  Upload Document
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Add a new employment document.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close upload dialog"
                onClick={() => setShowUpload(false)}
                className="cursor-pointer rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpload} className="space-y-5 p-5 sm:p-6">
              <div>
                <label htmlFor="upload-document-type" className="mb-2 block text-sm font-semibold text-slate-700">
                  Document Type *
                </label>
                <Select
                  id="upload-document-type"
                  required
                  value={form.documentType}
                  onChange={(documentType) => setForm({ ...form, documentType })}
                  options={typeOptions.slice(1)}
                  ariaLabel="Select document type"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Document Name *
                </label>
                <input
                  required
                  value={form.documentName}
                  onChange={(e) =>
                    setForm({ ...form, documentName: e.target.value })
                  }
                  placeholder="e.g. Aadhaar Card"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Select File *
                </label>
                <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center transition hover:border-indigo-400 hover:bg-indigo-50/50">
                  <div className="mb-3 rounded-xl bg-indigo-100 p-3 text-indigo-600">
                    <Upload size={24} />
                  </div>
                  <span className="text-sm font-semibold text-slate-700">
                    {form.document?.name || "Click to select a file"}
                  </span>
                  <span className="mt-2 text-xs text-slate-500">
                    PDF, JPG or PNG · Maximum 5 MB
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={(e) =>
                      setForm({
                        ...form,
                        document: e.target.files?.[0] || null,
                      })
                    }
                  />
                </label>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUpload(false)}
                  className="min-h-11 flex-1 cursor-pointer rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={uploading}
                  className="flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {uploading ? (
                    <>
                      <RefreshCw size={17} className="animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload size={17} />
                      Upload Document
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Selected document details */}
      {selectedDocument && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-md overflow-hidden rounded-2xl border border-white/70 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <FileText size={19} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Document Details</h2>
                  <p className="mt-0.5 text-xs text-slate-500">File information and review status</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close document details"
                onClick={() => setSelectedDocument(null)}
                className="cursor-pointer rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 p-5 sm:p-6">
              <DetailRow
                label="Document Name"
                value={selectedDocument.documentName}
              />
              <DetailRow
                label="Document Type"
                value={formatType(selectedDocument.documentType)}
              />
              <DetailRow label="File Name" value={selectedDocument.fileName} />
              <DetailRow
                label="Uploaded On"
                value={formatDate(selectedDocument.createdAt)}
              />
              <DetailRow
                label="Verification Status"
                value={formatType(selectedDocument.verificationStatus)}
              />
              <DetailRow
                label="Remarks"
                value={selectedDocument.remarks || "No remarks"}
              />
              <button
                type="button"
                onClick={() => setSelectedDocument(null)}
                className="mt-5 min-h-11 w-full cursor-pointer rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatusBadge = ({ status, getStyle }) => (
  <span
    className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${getStyle(status)}`}
  >
    {formatType(status || "PENDING")}
  </span>
);

const DetailRow = ({ label, value }) => (
  <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
    <span className="text-sm text-slate-500">{label}</span>
    <span className="max-w-[60%] break-words text-right text-sm font-semibold text-slate-800">
      {value || "—"}
    </span>
  </div>
);

export default MyDocuments;
