import { useState, type ReactElement, type FormEvent } from "react";
import { useLogFilters, type LogFilter } from "./useLogFilters";

interface LogFiltersPanelProps {
  workspaceId: string;
}

const DEFAULT_DENY_TOKEN = "<REDACTED:custom>";

function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  return value.slice(0, max - 1) + "…";
}

export function LogFiltersPanel({
  workspaceId,
}: LogFiltersPanelProps): ReactElement {
  const { filters, loading, error, create, toggle, remove } =
    useLogFilters(workspaceId);

  const [filterId, setFilterId] =
    useState<"deny-pattern" | "drop-pattern">("deny-pattern");
  const [pattern, setPattern] = useState("");
  const [token, setToken] = useState(DEFAULT_DENY_TOKEN);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!pattern.trim()) {
      setFormError("Pattern is required");
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      const config: { pattern: string; token?: string } = {
        pattern: pattern.trim(),
      };
      if (filterId === "deny-pattern") {
        config.token = token.trim() || DEFAULT_DENY_TOKEN;
      }
      await create({ filter_id: filterId, config });
      setPattern("");
      setToken(DEFAULT_DENY_TOKEN);
      setFilterId("deny-pattern");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "create failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (
    f: LogFilter,
    nextEnabled: boolean
  ): Promise<void> => {
    try {
      await toggle(f.id, nextEnabled);
    } catch {
      // no-op; row stays as-is, refresh failure surfaces via hook error
    }
  };

  const handleDelete = async (f: LogFilter): Promise<void> => {
    const ok = window.confirm(
      `Delete this ${f.filter_id} for "${truncate(f.config.pattern, 40)}"?`
    );
    if (!ok) return;
    try {
      await remove(f.id);
    } catch {
      // surface via hook error on refresh
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-base font-semibold text-muted-foreground">
          Log filters
        </h2>
        <span className="text-xs text-muted-foreground">
          {filters.length} active
        </span>
      </div>

      {error ? (
        <div className="rounded border border-danger bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="text-sm text-muted-foreground">Loading filters</div>
      ) : filters.length === 0 ? (
        <div className="rounded border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
          No filters configured.
        </div>
      ) : (
        <ul className="flex flex-col divide-y divide-neutral-100 rounded border border-border">
          {filters.map((f) => (
            <li
              key={f.id}
              className="flex items-center gap-3 px-3 py-2 text-sm"
            >
              <span
                className={
                  f.filter_id === "deny-pattern"
                    ? "rounded bg-warning/10 px-2 py-0.5 text-xs font-medium text-warning"
                    : "rounded bg-muted px-2 py-0.5 text-xs font-medium text-foreground"
                }
              >
                {f.filter_id}
              </span>
              <code className="flex-1 truncate font-mono text-xs text-muted-foreground">
                {truncate(f.config.pattern, 40)}
              </code>
              {f.filter_id === "deny-pattern" && f.config.token ? (
                <code className="rounded bg-accent px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                  {f.config.token}
                </code>
              ) : null}
              <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={f.enabled}
                  onChange={(e) => handleToggle(f, e.target.checked)}
                  className="h-4 w-4 rounded border-border"
                />
                enabled
              </label>
              <button
                type="button"
                onClick={() => handleDelete(f)}
                className="rounded border border-border px-2 py-1 text-xs text-muted-foreground hover:border-danger hover:bg-danger/10 hover:text-danger"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 rounded border border-border bg-accent p-3"
      >
        <div className="text-sm font-medium text-muted-foreground">Add filter</div>

        <div className="flex gap-4 text-sm text-muted-foreground">
          <label className="flex items-center gap-1.5">
            <input
              type="radio"
              name="filter_id"
              value="deny-pattern"
              checked={filterId === "deny-pattern"}
              onChange={() => setFilterId("deny-pattern")}
            />
            deny-pattern
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="radio"
              name="filter_id"
              value="drop-pattern"
              checked={filterId === "drop-pattern"}
              onChange={() => setFilterId("drop-pattern")}
            />
            drop-pattern
          </label>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="log-filter-pattern"
            className="text-xs font-medium text-muted-foreground"
          >
            Pattern
          </label>
          <input
            id="log-filter-pattern"
            type="text"
            required
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            placeholder="e.g. password=\\S+"
            className="rounded border border-border bg-background px-2 py-1.5 text-sm font-mono text-muted-foreground focus:border-border focus:outline-none"
          />
        </div>

        {filterId === "deny-pattern" ? (
          <div className="flex flex-col gap-1">
            <label
              htmlFor="log-filter-token"
              className="text-xs font-medium text-muted-foreground"
            >
              Replacement token
            </label>
            <input
              id="log-filter-token"
              type="text"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder={DEFAULT_DENY_TOKEN}
              className="rounded border border-border bg-background px-2 py-1.5 text-sm font-mono text-muted-foreground focus:border-border focus:outline-none"
            />
          </div>
        ) : null}

        {formError ? (
          <div className="text-xs text-danger">{formError}</div>
        ) : null}

        <div>
          <button
            type="submit"
            disabled={submitting}
            className="rounded bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Adding" : "Add filter"}
          </button>
        </div>
      </form>
    </div>
  );
}
