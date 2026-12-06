export default function Loading() {
  return (
    <div role="status" className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 rounded-full border-2 border-border border-t-primary motion-safe:animate-spin" />
        <p className="text-sm text-muted-foreground">Loading</p>
      </div>
    </div>
  );
}
