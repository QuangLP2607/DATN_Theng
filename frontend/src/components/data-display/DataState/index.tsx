import type { ReactNode } from "react";
import classNames from "classnames/bind";

import Loading from "@/components/feedback/Loading";
import ErrorState from "@/components/feedback/ErrorState";

import styles from "./DataState.module.scss";

const cx = classNames.bind(styles);

interface DataStateProps {
  loading: boolean;
  hasData: boolean;
  error: string | null;
  onRetry: () => void;
  children: ReactNode;
  fallback?: ReactNode;
  className?: string;
}

export default function DataState({
  loading,
  hasData,
  error,
  onRetry,
  children,
  fallback,
  className,
}: DataStateProps) {
  if (loading && !hasData) {
    return <Loading />;
  }

  return (
    <div className={cx("data-state", className)}>
      {error && !hasData ? (
        <>
          {fallback}
          <ErrorState message={error} onRetry={onRetry} loading={loading} />
        </>
      ) : (
        <>
          {children}

          {error && (
            <ErrorState message={error} onRetry={onRetry} loading={loading} />
          )}
        </>
      )}
    </div>
  );
}
