"use client";

import { use } from "react";
import { ProjectSettings } from "@/modules/settings/components/project-settings";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function ProjectSettingsPage({ params }: PageProps) {
  const { id } = use(params);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">App settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Details, sharing, AI, security and the web address for this app.
        </p>
      </div>
      <ProjectSettings projectId={id} />
    </div>
  );
}
