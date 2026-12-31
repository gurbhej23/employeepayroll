import { ChevronLeft, ChevronRight } from "lucide-react";
import Button from "./Button";

export default function PaginationControls({
  pagination = {},
  onPageChange,
  loading = false,
  itemLabel = "records",
  className = "",
}) {
  const currentPage = Math.max(1, Number(pagination.currentPage) || 1);
  const limit = Math.max(1, Number(pagination.limit) || 10);
  const totalItems = Math.max(
    0,
    Number(
      pagination.totalItems ??
        pagination.totalEmployees ??
        pagination.totalDepartments ??
        pagination.count ??
        0,
    ),
  );
  const totalPages = Math.max(
    1,
    Number(pagination.totalPages) || Math.ceil(totalItems / limit),
  );
  const firstItem = totalItems === 0 ? 0 : (currentPage - 1) * limit + 1;
  const lastItem = Math.min(currentPage * limit, totalItems);

  return (
    <div className={`flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${className}`}>
      <p className="text-xs font-medium text-slate-500">
        Showing {firstItem}–{lastItem} of {totalItems} {itemLabel}
        {totalPages > 1 ? ` · Page ${currentPage} of ${totalPages}` : ""}
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="icon"
          disabled={loading || currentPage <= 1}
          onClick={() => onPageChange?.(currentPage - 1)}
          icon={ChevronLeft}
          aria-label="Previous page"
          title="Previous page"
        />
        <Button
          type="button"
          variant="secondary"
          size="icon"
          disabled={loading || currentPage >= totalPages}
          onClick={() => onPageChange?.(currentPage + 1)}
          icon={ChevronRight}
          aria-label="Next page"
          title="Next page"
        />
      </div>
    </div>
  );
}
