import { FiClock } from "@react-icons/all-files/fi/FiClock";

import type { AdminChatConfig } from "@/types/chat-config";
import {
  ChatConfigCardContent,
  ChatConfigCardHeader,
} from "@/components/admin/chat-config/ChatConfigHelpers";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

export type CachingCardProps = {
  cache: AdminChatConfig["cache"];
  isFormBusy: boolean;
  updateConfig: (updater: (prev: AdminChatConfig) => AdminChatConfig) => void;
};

export function CachingCard({
  cache,
  isFormBusy,
  updateConfig,
}: CachingCardProps) {
  const copy = useAdminCopy().chatConfig.caching;
  const handleResponseCacheTtlChange = (nextValue: string) => {
    updateConfig((prev) => ({
      ...prev,
      cache: {
        ...prev.cache,
        responseTtlSeconds: Number(nextValue),
      },
    }));
  };

  const handleRetrievalCacheTtlChange = (nextValue: string) => {
    updateConfig((prev) => ({
      ...prev,
      cache: {
        ...prev.cache,
        retrievalTtlSeconds: Number(nextValue),
      },
    }));
  };

  return (
    <Card>
      <ChatConfigCardHeader
        icon={<FiClock aria-hidden="true" />}
        title={copy.title}
        description={copy.description}
      />
      <ChatConfigCardContent className="space-y-4">
        <div className="ai-field">
          <Label htmlFor="cache-response-ttl" className="ai-field__label">
            {copy.responseTtl.label}
          </Label>
          <Input
            id="cache-response-ttl"
            type="number"
            min={0}
            value={cache.responseTtlSeconds}
            onChange={(event) =>
              handleResponseCacheTtlChange(event.target.value)
            }
            disabled={isFormBusy}
          />
          <p className="ai-field__description">
            {copy.responseTtl.description}
          </p>
        </div>

        <div className="ai-field">
          <Label htmlFor="cache-retrieval-ttl" className="ai-field__label">
            {copy.retrievalTtl.label}
          </Label>
          <Input
            id="cache-retrieval-ttl"
            type="number"
            min={0}
            value={cache.retrievalTtlSeconds}
            onChange={(event) =>
              handleRetrievalCacheTtlChange(event.target.value)
            }
            disabled={isFormBusy}
          />
          <p className="ai-field__description">
            {copy.retrievalTtl.description}
          </p>
        </div>
      </ChatConfigCardContent>
    </Card>
  );
}
