import { type FormEvent, type JSX, useMemo } from "react";

import type { Tone } from "@/lib/tone";
import { Button } from "@/components/ui/button";
import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusPill } from "@/components/ui/status-pill";
import {
  type RefreshStatus,
  usePublicSiteRefresh,
} from "@/hooks/usePublicSiteRefresh";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

const statusToneMap: Record<RefreshStatus, Tone> = {
  idle: "neutral",
  refreshing: "info",
  success: "success",
  error: "danger",
};

export function PublicSiteRefreshPanel(): JSX.Element {
  const copy = useAdminCopy().ingestion.publicSiteRefresh;
  const statusLabelMap: Record<RefreshStatus, string> = copy.status;
  const refresh = usePublicSiteRefresh();
  const isPathEmpty = useMemo(
    () => refresh.path.trim().length === 0,
    [refresh.path],
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void refresh.refresh();
  };

  return (
    <section className="ai-card space-y-4">
      <CardHeader className="flex flex-wrap items-start justify-between gap-5">
        <div className="flex flex-col gap-2">
          <CardTitle>{copy.title}</CardTitle>
          <CardDescription>{copy.description}</CardDescription>
        </div>
        <StatusPill tone={statusToneMap[refresh.status]}>
          {statusLabelMap[refresh.status]}
        </StatusPill>
      </CardHeader>

      <form className="space-y-4 px-5 pb-5" onSubmit={handleSubmit}>
        <div className="ai-field">
          <Label htmlFor="public-site-refresh-path" className="ai-field__label">
            {copy.pathLabel}
          </Label>
          <Input
            id="public-site-refresh-path"
            value={refresh.path}
            onChange={(event) => refresh.setPath(event.target.value)}
            // copy-exempt: an example public path, shown as data
            placeholder="/studio"
            disabled={refresh.isRefreshing}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="submit"
            loading={refresh.isRefreshing}
            disabled={isPathEmpty || refresh.isRefreshing}
          >
            {copy.submit}
          </Button>
          <p aria-live="polite" className="ai-meta-text" role="status">
            {refresh.message}
          </p>
        </div>
      </form>
    </section>
  );
}
