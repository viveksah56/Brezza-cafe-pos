import { AlertCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { FormActionStatus, type FormActionState } from "./action-state";

interface FormActionFeedbackProps<TData = unknown> {
  state: FormActionState<TData>;
  className?: string;
}

export function FormActionFeedback<TData = unknown>({
  state,
  className,
}: FormActionFeedbackProps<TData>) {
  if (state.status === FormActionStatus.IDLE || !state.message) {
    return null;
  }

  const isError = state.status === FormActionStatus.ERROR;

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={cn(
        "flex items-center gap-2 rounded-lg border px-3 py-2 text-body-sm",
        isError
          ? "border-destructive/30 bg-destructive-soft/50 text-destructive-soft-foreground"
          : "border-success/30 bg-success-soft text-success-soft-foreground",
        className,
      )}
    >
      {isError ? (
        <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
      )}
      <span className="min-w-0">{state.message}</span>
    </div>
  );
}
