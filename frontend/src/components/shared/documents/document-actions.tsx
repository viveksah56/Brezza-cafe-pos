import { Eye, FileSpreadsheet, FileText, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface DocumentActionsProps {
  canDownloadPdf?: boolean;
  canDownloadExcel?: boolean;
  canPrint?: boolean;
  canPreview?: boolean;
  isLoading?: boolean;
  pdfLabel?: string;
  excelLabel?: string;
  onDownloadPdf?: () => void | Promise<void>;
  onDownloadExcel?: () => void | Promise<void>;
  onPrint?: () => void | Promise<void>;
  onPreview?: () => void | Promise<void>;
  className?: string;
}

/**
 * Shared, endpoint-agnostic document action bar for detail and report pages.
 */
export function DocumentActions({
  canDownloadPdf = false,
  canDownloadExcel = false,
  canPrint = false,
  canPreview = false,
  isLoading = false,
  pdfLabel = "PDF",
  excelLabel = "Excel",
  onDownloadPdf,
  onDownloadExcel,
  onPrint,
  onPreview,
  className,
}: DocumentActionsProps) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2 print:hidden", className)}>
      {canPreview && onPreview ? (
        <Button
          type="button"
          variant="outline"
          onClick={onPreview}
          disabled={isLoading}
          className="min-h-11 gap-2"
        >
          <Eye className="size-4" aria-hidden="true" />
          <span>Preview</span>
        </Button>
      ) : null}
      {canDownloadPdf && onDownloadPdf ? (
        <Button
          type="button"
          variant="outline"
          onClick={onDownloadPdf}
          disabled={isLoading}
          className="min-h-11 gap-2"
        >
          <FileText className="size-4" aria-hidden="true" />
          <span>{pdfLabel}</span>
        </Button>
      ) : null}
      {canDownloadExcel && onDownloadExcel ? (
        <Button
          type="button"
          variant="outline"
          onClick={onDownloadExcel}
          disabled={isLoading}
          className="min-h-11 gap-2"
        >
          <FileSpreadsheet className="size-4" aria-hidden="true" />
          <span>{excelLabel}</span>
        </Button>
      ) : null}
      {canPrint && onPrint ? (
        <Button
          type="button"
          variant="outline"
          onClick={onPrint}
          disabled={isLoading}
          className="min-h-11 gap-2"
        >
          <Printer className="size-4" aria-hidden="true" />
          <span>Print</span>
        </Button>
      ) : null}
    </div>
  );
}
