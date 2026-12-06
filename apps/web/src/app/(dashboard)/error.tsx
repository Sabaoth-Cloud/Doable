"use client";

import { ErrorState } from "@/components/system/error-state";

export default function DashboardError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorState {...props} label="Dashboard error" />;
}
