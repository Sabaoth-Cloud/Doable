"use client";

import { ErrorState } from "@/components/system/error-state";

export default function Error(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorState {...props} label="App error" />;
}
