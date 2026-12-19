import { FiBarChart2 } from "@react-icons/all-files/fi/FiBarChart2";
import Link from "next/link";
import { Fragment } from "react";

import type { AdminChatConfig } from "@/types/chat-config";
import {
  ChatConfigCardContent,
  ChatConfigCardHeader,
} from "@/components/admin/chat-config/ChatConfigHelpers";
import { Card } from "@/components/ui/card";
import { GridPanel } from "@/components/ui/grid-panel";
import { Input } from "@/components/ui/input";
import { RAG_WEIGHT_MAX, RAG_WEIGHT_MIN } from "@/hooks/use-admin-chat-config";
import { DOC_TYPE_OPTIONS, PERSONA_TYPE_OPTIONS } from "@/lib/rag/metadata";
import { DOC_TYPE_WEIGHTS, PERSONA_WEIGHTS } from "@/lib/rag/ranking";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

export type RagRankingCardProps = {
  ragRanking: AdminChatConfig["ragRanking"];
  updateDocTypeWeight: (
    docType: (typeof DOC_TYPE_OPTIONS)[number],
    value: number,
  ) => void;
  updatePersonaWeight: (
    persona: (typeof PERSONA_TYPE_OPTIONS)[number],
    value: number,
  ) => void;
};

export function RagRankingCard({
  ragRanking,
  updateDocTypeWeight,
  updatePersonaWeight,
}: RagRankingCardProps) {
  const copy = useAdminCopy().chatConfig.ragRanking;
  return (
    <Card>
      <ChatConfigCardHeader
        icon={<FiBarChart2 aria-hidden="true" />}
        title={copy.title}
        description={
          <>
            {copy.description}{" "}
            <Link
              href="/admin/documents"
              className="underline underline-offset-2 hover:text-[color:var(--ai-text-strong)]"
            >
              {copy.editMetadataLink}
            </Link>
          </>
        }
      />
      <ChatConfigCardContent className="grid grid-cols-1 gap-4 lg:grid-cols-2 items-start">
        <GridPanel className="gap-4 rounded-2xl border border-[var(--ai-role-border-muted)] bg-[var(--ai-role-surface-1)] px-4 py-4">
          <div className="grid grid-cols-[minmax(180px,1fr)_minmax(0,1fr)] gap-3 items-start">
            <div className="t-eyebrow text-[color:var(--ai-text-strong)]">
              {copy.columns.docType}
            </div>
            <div className="t-eyebrow text-[color:var(--ai-text-strong)]">
              {copy.columns.weight}
            </div>
            {DOC_TYPE_OPTIONS.map((docType) => {
              const label = docType.replace("_", " ");
              const value =
                ragRanking?.docTypeWeights?.[docType] ??
                DOC_TYPE_WEIGHTS[docType] ??
                1;
              return (
                <Fragment key={docType}>
                  <div className="ai-label-emphasis text-[color:var(--ai-text-muted)] capitalize">
                    {label}
                  </div>
                  <div>
                    <Input
                      type="number"
                      min={RAG_WEIGHT_MIN}
                      max={RAG_WEIGHT_MAX}
                      step={0.05}
                      value={value}
                      onChange={(event) =>
                        updateDocTypeWeight(
                          docType,
                          Number(event.target.value) || 0,
                        )
                      }
                      aria-label={copy.weightAriaLabel(label)}
                    />
                  </div>
                </Fragment>
              );
            })}
          </div>
          <p className="mt-3 ai-meta-text">{copy.docTypeHelp}</p>
        </GridPanel>

        <GridPanel className="gap-4 rounded-2xl border border-[var(--ai-role-border-muted)] bg-[var(--ai-role-surface-1)] px-4 py-4">
          <div className="grid grid-cols-[minmax(180px,1fr)_minmax(0,1fr)] gap-3 items-start">
            <div className="t-eyebrow text-[color:var(--ai-text-strong)]">
              {copy.columns.personaType}
            </div>
            <div className="t-eyebrow text-[color:var(--ai-text-strong)]">
              {copy.columns.weight}
            </div>
            {PERSONA_TYPE_OPTIONS.map((persona) => {
              const label = persona.replace("_", " ");
              const value =
                ragRanking?.personaTypeWeights?.[persona] ??
                PERSONA_WEIGHTS[persona] ??
                1;
              return (
                <Fragment key={persona}>
                  <div className="ai-label-emphasis text-[color:var(--ai-text-muted)] capitalize">
                    {label}
                  </div>
                  <div>
                    <Input
                      type="number"
                      min={RAG_WEIGHT_MIN}
                      max={RAG_WEIGHT_MAX}
                      step={0.05}
                      value={value}
                      onChange={(event) =>
                        updatePersonaWeight(
                          persona,
                          Number(event.target.value) || 0,
                        )
                      }
                      aria-label={copy.weightAriaLabel(label)}
                    />
                  </div>
                </Fragment>
              );
            })}
          </div>
          <p className="mt-3 ai-meta-text">{copy.personaHelp}</p>
        </GridPanel>
      </ChatConfigCardContent>
    </Card>
  );
}
