import type { GetServerSideProps } from "next";
import { FiChevronDown } from "@react-icons/all-files/fi/FiChevronDown";
import Head from "next/head";
import { type JSX, useMemo, useState } from "react";

import { AdminPageShell } from "@/components/admin/layout/AdminPageShell";
import { InlineAlert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardStatTile } from "@/components/ui/dashboard-stat-tile";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/status-pill";
import {
  type AdminLocaleProps,
  readAdminLocale,
} from "@/lib/admin/request-locale";
import {
  type InterviewBankPreviewEntry,
  previewInterviewBank,
} from "@/lib/rag/sources/interview-bank";
import { adminTabTitle } from "@/lib/tab-title";
import { type AdminCopy } from "@/lib/ui-copy/admin";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";
import { cn } from "@/lib/utils";

// The adapter's reason slugs, mapped onto their catalog entries.
function reasonCopy(
  copy: AdminCopy["interviewBank"],
): Record<string, { label: string; hint: string }> {
  return {
    "status-not-publishable": copy.reasons.statusNotPublishable,
    "not-opted-in": copy.reasons.notOptedIn,
    "no-question": copy.reasons.noQuestion,
    "no-answer-sections": copy.reasons.noAnswerSections,
    "confidential-name": copy.reasons.confidentialName,
  };
}

// Categories are slugs in the frontmatter ("ai-security-enterprise-risk-and-operations").
// The longest is 42 characters, so the column is sized to hold it on one line.
function humanizeCategory(value: string | null): string {
  if (!value) return "—";
  return value
    .replaceAll("-", " ")
    .replace(/^./, (c) => c.toUpperCase())
    .replaceAll(/\b(ai|pm)\b/gi, (word) => word.toUpperCase());
}

type PageProps = AdminLocaleProps & {
  entries: InterviewBankPreviewEntry[];
  total: number;
  eligible: number;
  error: string | null;
};

export default function InterviewBankPage({
  entries,
  total,
  eligible,
  error,
}: PageProps): JSX.Element {
  const copy = useAdminCopy().interviewBank;
  const PAGE_NAME = copy.page;
  const PAGE_TAB_TITLE = adminTabTitle(PAGE_NAME);
  const PAGE_QUESTION = copy.subtitle;
  const { REASON_LABEL, REASON_HINT } = useMemo(() => {
    const entries = Object.entries(reasonCopy(copy));
    return {
      REASON_LABEL: Object.fromEntries(
        entries.map(([reason, entry]) => [reason, entry.label]),
      ) as Record<string, string>,
      REASON_HINT: Object.fromEntries(
        entries.map(([reason, entry]) => [reason, entry.hint]),
      ) as Record<string, string>,
    };
  }, [copy]);
  const [expanded, setExpanded] = useState<string | null>(null);

  const heldBack = total - eligible;
  const withheld = useMemo(
    () => entries.filter((entry) => entry.reason === "confidential-name"),
    [entries],
  );
  const byReason = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of entries) {
      if (entry.eligible || !entry.reason) continue;
      counts.set(entry.reason, (counts.get(entry.reason) ?? 0) + 1);
    }
    return [...counts.entries()].toSorted((a, b) => b[1] - a[1]);
  }, [entries]);

  const columns = useMemo<DataTableColumn<InterviewBankPreviewEntry>[]>(
    () => [
      {
        header: copy.table.columns.published,
        align: "left",
        width: "132px",
        render: (entry) =>
          entry.eligible ? (
            <StatusPill tone="success">{copy.table.yes}</StatusPill>
          ) : (
            <StatusPill tone="neutral">{copy.table.no}</StatusPill>
          ),
      },
      {
        header: copy.table.columns.question,
        render: (entry) => entry.question ?? entry.slug,
      },
      {
        header: copy.table.columns.category,
        align: "left",
        variant: "muted",
        width: "270px",
        render: (entry) => humanizeCategory(entry.category),
      },
      {
        header: copy.table.columns.status,
        align: "left",
        variant: "muted",
        width: "140px",
        render: (entry) => entry.status ?? "—",
      },
      {
        header: copy.table.columns.reviewed,
        align: "left",
        variant: "muted",
        width: "120px",
        render: (entry) => entry.lastReviewed ?? "—",
      },
      {
        // "Why not" and a character count are mutually exclusive — a published question has
        // a size and no reason, a held-back one has a reason and no size — so as two columns
        // each sat half empty and the table filled with em dashes.
        header: copy.table.columns.detail,
        align: "left",
        variant: "muted",
        width: "180px",
        render: (entry) => {
          if (entry.eligible) {
            return copy.table.characters(
              (entry.characters ?? 0).toLocaleString("en-US"),
            );
          }
          const label = REASON_LABEL[entry.reason ?? ""] ?? entry.reason;
          if (entry.reason !== "confidential-name") return label;
          // The one exclusion that is a defect rather than a state, so it says which words.
          return (
            <StatusPill tone="danger">
              {copy.table.confidentialMatches(
                label ?? "",
                entry.confidentialMatches,
              )}
            </StatusPill>
          );
        },
      },
      {
        // The expand affordance is an icon button on the right, as in the runs table —
        // text in this position reads as another data column and pulls away from its row.
        header: (
          <span className="sr-only">{copy.table.columns.publishedText}</span>
        ),
        align: "right",
        width: "72px",
        render: (entry) => {
          if (!entry.eligible) return null;
          const isExpanded = expanded === entry.slug;
          return (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setExpanded(isExpanded ? null : entry.slug)}
              aria-expanded={isExpanded}
              aria-label={
                isExpanded ? copy.table.hideText : copy.table.showText
              }
            >
              <FiChevronDown
                aria-hidden="true"
                className={cn(
                  "h-4 w-4 transition-transform duration-150",
                  isExpanded && "rotate-180",
                )}
              />
            </Button>
          );
        },
      },
    ],
    [REASON_LABEL, copy, expanded],
  );

  return (
    <>
      <Head>
        <title>{PAGE_TAB_TITLE}</title>
      </Head>
      <AdminPageShell
        section="interview-bank"
        page={PAGE_NAME}
        header={{ title: PAGE_NAME, subtitle: PAGE_QUESTION }}
      >
        {error ? (
          <InlineAlert severity="warning" title={copy.readError.title}>
            {error}
            <br />
            {copy.readError.intro} <code>{copy.readError.tokenEnv}</code>
            {copy.readError.middle} <code>{copy.readError.namesFile}</code>{" "}
            {copy.readError.outro}
          </InlineAlert>
        ) : null}

        {withheld.length > 0 ? (
          <InlineAlert
            severity="warning"
            title={copy.withheld.title(withheld.length)}
          >
            {copy.withheld.body(withheld.map((entry) => entry.slug).join(", "))}
          </InlineAlert>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-3">
          <DashboardStatTile label={copy.stats.questions} value={total} />
          <DashboardStatTile
            label={copy.stats.published}
            value={eligible}
            valueTone={eligible > 0 ? "strong" : "muted"}
          />
          <DashboardStatTile label={copy.stats.heldBack} value={heldBack} />
        </div>

        <CardHeader>
          <CardTitle>{copy.gate.title}</CardTitle>
          <CardDescription>
            {copy.gate.intro} <code>{copy.gate.statusDrafted}</code>
            {", "}
            <code>{copy.gate.statusReviewed}</code>
            {copy.gate.statusOr} <code>{copy.gate.statusDeliveryReady}</code>{" "}
            <strong>{copy.gate.and}</strong> {copy.gate.optInIntro}{" "}
            <code>{copy.gate.optInToken}</code>
            {copy.gate.embeddedIntro} <code>{copy.gate.shortVersion}</code>{" "}
            {copy.gate.embeddedAnd} <code>{copy.gate.answerDraft}</code>{" "}
            {copy.gate.privateIntro} <code>{copy.gate.evidenceNotes}</code>
            {", "}
            <code>{copy.gate.gaps}</code>
            {", "}
            <code>{copy.gate.improvementNotes}</code> {copy.gate.outro}
            {byReason.length > 0 ? (
              <>
                {" "}
                {copy.gate.heldBack(
                  byReason.map(([reason, count]) =>
                    copy.gate.heldBackItem(
                      count,
                      REASON_HINT[reason]
                        ? (REASON_LABEL[reason]?.toLowerCase() ?? "")
                        : reason,
                    ),
                  ),
                )}
              </>
            ) : null}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <DataTable
            columns={columns}
            data={entries}
            rowKey={(entry) => entry.slug}
            emptyMessage={copy.table.empty}
            renderRowDetails={(entry) =>
              expanded === entry.slug && entry.text ? (
                // Verbatim, not rendered: the point is to read what is embedded, and
                // markdown rendering would hide whitespace and stray headings.
                <pre className="max-h-[28rem] overflow-auto whitespace-pre-wrap break-words text-sm leading-relaxed">
                  {entry.text}
                </pre>
              ) : null
            }
          />
        </CardContent>
      </AdminPageShell>
    </>
  );
}

export const getServerSideProps: GetServerSideProps<PageProps> = async (
  context,
) => {
  const { adminLocale, adminViaGateway } = readAdminLocale(context.req);
  // Rendered on the server so the page arrives with its data. The bank is ~46 files fetched
  // from GitHub; doing that after paint left the table empty for seconds.
  let entries: InterviewBankPreviewEntry[] = [];
  let total = 0;
  let eligible = 0;
  let error: string | null = null;

  try {
    const preview = await previewInterviewBank();
    entries = preview.entries;
    total = preview.total;
    eligible = preview.eligible;
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  }

  return {
    props: { entries, total, eligible, error, adminLocale, adminViaGateway },
  };
};
