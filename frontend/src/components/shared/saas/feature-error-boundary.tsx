import { type ReactNode, Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { ErrorState } from "./error-state";
import { LoadingState } from "./loading-state";

interface FeatureErrorBoundaryProps {
  children: ReactNode;
  title?: string;
  loadingLabel?: string;
  onReset?: () => void;
}

export function FeatureErrorBoundary({
  children,
  title = "Something went wrong in this section",
  loadingLabel = "Loading section…",
  onReset,
}: FeatureErrorBoundaryProps) {
  return (
    <ErrorBoundary
      onReset={onReset}
      fallbackRender={({ error, resetErrorBoundary }) => (
        <ErrorState
          title={title}
          error={error instanceof Error ? error : new Error("Unexpected error")}
          onRetry={resetErrorBoundary}
        />
      )}
    >
      <Suspense fallback={<LoadingState label={loadingLabel} />}>
        {children}
      </Suspense>
    </ErrorBoundary>
  );
}
