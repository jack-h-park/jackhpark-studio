import type { GetServerSideProps } from "next";
import { FiChevronDown } from "@react-icons/all-files/fi/FiChevronDown";
import { FiMessageSquare } from "@react-icons/all-files/fi/FiMessageSquare";
import Head from "next/head";
import { type JSX, useMemo, useState } from "react";

import { AdminPageShell } from "@/components/admin/layout/AdminPageShell";
import { IngestionSubNav } from "@/components/admin/navigation/IngestionSubNav";
import { AiPageChrome } from "@/components/AiPageChrome";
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
  type InterviewBankPreviewEntry,
  previewInterviewBank,
} from "@/lib/rag/sources/interview-bank";
import { loadNotionNavigationHeader } from "@/lib/server/notion-header";
import { adminTabTitle } from "@/lib/tab-title";
import { cn } from "@/lib/utils";

const PAGE_TITLE = "Interview Q&A Bank";
const PAGE_TAB_TITLE = adminTabTitle("Interview bank");

// Phrased as what to do about it, not as an error code.
const REASON_LABEL: Record<string, string> = {
  "status-not-publishable": "No supported draft",
  "not-opted-in": "Not opted in",
  "no-question": "No question in frontmatter",
  "no-answer-sections": "No answer sections",
  "confidential-name": "Names an unannounced product",
};

// Categories are slugs in the frontmatter ("ai-security-enterprise-risk-and-operations").
// The longest is 42 characters, so the column is sized to hold it on one line.
function humanizeCategory(value: string | null): string {
  if (!value) return "—";
  return value
    .replaceAll("-", " ")
    .replace(/^./, (c) => c.toUpperCase())
    .replaceAll(/\b(ai|pm)\b/gi, (word) => word.toUpperCase());
}

const REASON_HINT: Record<string, string> = {
  "status-not-publishable": "Develop it to drafted before it can be published.",
  "not-opted-in": "Add publish_to_jackgpt: true to publish it.",
  "no-question": "Add a question: field.",
  "no-answer-sections": "Add a ## Short Version or ## Answer Draft.",
  "confidential-name":
    "Describe the product without its name, or mark it public in the wiki's confidential-names list once it is announced.",
};

type PageProps = {
  entries: InterviewBankPreviewEntry[];
  total: number;
  eligible: number;
  error: string | null;
  headerRecordMap: Awaited<
    ReturnType<typeof loadNotionNavigationHeader>
  >["headerRecordMap"];
  headerBlockId: Awaited<
    ReturnType<typeof loadNotionNavigationHeader>
  >["headerBlockId"];
};

export default function InterviewBankPage({
  entries,
  total,
  eligible,
  error,
  headerRecordMap,
  headerBlockId,
}: PageProps): JSX.Element {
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
        header: "Published",
        align: "left",
        width: "132px",
        render: (entry) =>
          entry.eligible ? (
            <StatusPill variant="success">Yes</StatusPill>
          ) : (
            <StatusPill variant="muted">No</StatusPill>
          ),
      },
      {
        header: "Question",
        render: (entry) => entry.question ?? entry.slug,
      },
      {
        header: "Category",
        align: "left",
        variant: "muted",
        width: "270px",
        render: (entry) => humanizeCategory(entry.category),
      },
      {
        header: "Status",
        align: "left",
        variant: "muted",
        width: "140px",
        render: (entry) => entry.status ?? "—",
      },
      {
        header: "Reviewed",
        align: "left",
        variant: "muted",
        width: "120px",
        render: (entry) => entry.lastReviewed ?? "—",
      },
      {
        // "Why not" and a character count are mutually exclusive — a published question has
        // a size and no reason, a held-back one has a reason and no size — so as two columns
        // each sat half empty and the table filled with em dashes.
        header: "Detail",
        align: "left",
        variant: "muted",
        width: "180px",
        render: (entry) => {
          if (entry.eligible) {
            return `${(entry.characters ?? 0).toLocaleString("en-US")} chars`;
          }
          const label = REASON_LABEL[entry.reason ?? ""] ?? entry.reason;
          if (entry.reason !== "confidential-name") return label;
          // The one exclusion that is a defect rather than a state, so it says which words.
          return (
            <StatusPill variant="error">
              {label}: {entry.confidentialMatches.join(", ")}
            </StatusPill>
          );
        },
      },
      {
        // The expand affordance is an icon button on the right, as in the runs table —
        // text in this position reads as another data column and pulls away from its row.
        header: <span className="sr-only">Published text</span>,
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
                isExpanded
                  ? "Hide the published text"
                  : "Show the published text"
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
    [expanded],
  );

  return (
    <>
      <Head>
        <title>{PAGE_TAB_TITLE}</title>
      </Head>
      <AiPageChrome
        headerRecordMap={headerRecordMap}
        headerBlockId={headerBlockId}
        bodyClassName="ai-body"
      >
        <AdminPageShell
          section="ingestion"
          header={{
            icon: <FiMessageSquare aria-hidden />,
            overline: "ADMIN · INGESTION",
            title: PAGE_TITLE,
            description:
              "What the next ingest would publish to JackGPT, before it publishes it.",
          }}
          headerExtension={<IngestionSubNav />}
        >
          {error ? (
            <InlineAlert severity="warning" title="Could not read the bank">
              {error}
              <br />
              The usual cause is a missing or expired{" "}
              <code>INTERVIEW_BANK_GITHUB_TOKEN</code>, or the wiki&apos;s{" "}
              <code>confidential-names.yaml</code> missing or malformed —
              nothing is published unchecked, so either one stops the ingest.
            </InlineAlert>
          ) : null}

          {withheld.length > 0 ? (
            <InlineAlert
              severity="warning"
              title={`${withheld.length} question(s) withheld: the published text names an unannounced product`}
            >
              {withheld.map((entry) => entry.slug).join(", ")}. The ingest
              refuses these and withdraws any copy an earlier run published.{" "}
              {REASON_HINT["confidential-name"]}
            </InlineAlert>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-3">
            <DashboardStatTile label="Questions" value={total} />
            <DashboardStatTile
              label="Published to JackGPT"
              value={eligible}
              valueTone={eligible > 0 ? "strong" : "muted"}
            />
            <DashboardStatTile label="Held back" value={heldBack} />
          </div>

          <CardHeader>
            <CardTitle>Publication gate</CardTitle>
            <CardDescription>
              A question is published only when its status is{" "}
              <code>drafted</code>, <code>reviewed</code>, or{" "}
              <code>delivery_ready</code> <strong>and</strong> its frontmatter
              carries <code>publish_to_jackgpt: true</code>. Only{" "}
              <code>## Short Version</code> and <code>## Answer Draft</code> are
              embedded — <code>## Evidence Notes</code>, <code>## Gaps</code>,{" "}
              <code>## Improvement Notes</code> and anything added later stay
              private. The embedded text must also carry no name from the
              wiki&apos;s list of unannounced products.
              {byReason.length > 0 ? (
                <>
                  {" "}
                  Held back:{" "}
                  {byReason
                    .map(
                      ([reason, count]) =>
                        `${count} ${REASON_HINT[reason] ? REASON_LABEL[reason]?.toLowerCase() : reason}`,
                    )
                    .join(", ")}
                  .
                </>
              ) : null}
            </CardDescription>
          </CardHeader>

          <CardContent>
            <DataTable
              columns={columns}
              data={entries}
              rowKey={(entry) => entry.slug}
              emptyMessage="No questions found in the bank."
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
      </AiPageChrome>
    </>
  );
}

export const getServerSideProps: GetServerSideProps<PageProps> = async () => {
  // Rendered on the server so the page arrives with its data. The bank is ~46 files fetched
  // from GitHub; doing that after paint left the table empty for seconds.
  const headerPromise = loadNotionNavigationHeader();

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

  const { headerRecordMap, headerBlockId } = await headerPromise;

  return {
    props: { entries, total, eligible, error, headerRecordMap, headerBlockId },
  };
};
