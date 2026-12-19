import { FiActivity } from "@react-icons/all-files/fi/FiActivity";

import type {
  AdminChatConfig,
  TelemetryDetailLevel,
} from "@/types/chat-config";
import {
  ChatConfigCardContent,
  ChatConfigCardHeader,
} from "@/components/admin/chat-config/ChatConfigHelpers";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Radiobutton } from "@/components/ui/radiobutton";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

export type TelemetryCardProps = {
  telemetry: AdminChatConfig["telemetry"];
  isFormBusy: boolean;
  updateConfig: (updater: (prev: AdminChatConfig) => AdminChatConfig) => void;
};

export function TelemetryCard({
  telemetry,
  isFormBusy,
  updateConfig,
}: TelemetryCardProps) {
  const copy = useAdminCopy().chatConfig.telemetry;
  const handleTelemetrySampleRateChange = (nextValue: string) => {
    updateConfig((prev) => ({
      ...prev,
      telemetry: {
        ...prev.telemetry,
        sampleRate: Number(nextValue),
      },
    }));
  };

  const handleTelemetryDetailLevelChange = (
    detailLevel: TelemetryDetailLevel,
  ) => {
    updateConfig((prev) => ({
      ...prev,
      telemetry: {
        ...prev.telemetry,
        detailLevel,
      },
    }));
  };

  return (
    <Card>
      <ChatConfigCardHeader
        icon={<FiActivity aria-hidden="true" />}
        title={copy.title}
        description={copy.description}
      />
      <ChatConfigCardContent className="space-y-4">
        <div className="ai-field">
          <Label htmlFor="telemetry-sample-rate" className="ai-field__label">
            {copy.sampleRate.label}
          </Label>
          <Input
            id="telemetry-sample-rate"
            type="number"
            min={0}
            max={1}
            step={0.05}
            value={telemetry.sampleRate}
            onChange={(event) =>
              handleTelemetrySampleRateChange(event.target.value)
            }
            disabled={isFormBusy}
          />
          <p className="ai-field__description">{copy.sampleRate.description}</p>
        </div>

        <div className="ai-field">
          <Label className="ai-field__label">{copy.detailLevel}</Label>
          <div className="space-y-1">
            <Radiobutton
              name="telemetry-detail"
              value="minimal"
              label={copy.levels.minimal.label}
              description={copy.levels.minimal.description}
              checked={telemetry.detailLevel === "minimal"}
              disabled={isFormBusy}
              onChange={(value) =>
                handleTelemetryDetailLevelChange(value as TelemetryDetailLevel)
              }
            />
            <Radiobutton
              name="telemetry-detail"
              value="standard"
              label={copy.levels.standard.label}
              description={copy.levels.standard.description}
              checked={telemetry.detailLevel === "standard"}
              disabled={isFormBusy}
              onChange={(value) =>
                handleTelemetryDetailLevelChange(value as TelemetryDetailLevel)
              }
            />
            <Radiobutton
              name="telemetry-detail"
              value="verbose"
              label={copy.levels.verbose.label}
              description={copy.levels.verbose.description}
              checked={telemetry.detailLevel === "verbose"}
              disabled={isFormBusy}
              onChange={(value) =>
                handleTelemetryDetailLevelChange(value as TelemetryDetailLevel)
              }
            />
          </div>
        </div>
      </ChatConfigCardContent>
    </Card>
  );
}
