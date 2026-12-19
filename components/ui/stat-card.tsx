import * as React from "react";

import type { Tone } from "@/lib/tone";

import { Card, CardContent } from "./card";
import { cn } from "./utils";

export type StatCardProps = {
  label: React.ReactNode;
  value: React.ReactNode;
  delta?: {
    text: string;
    tone?: Tone;
  };
  meta?: React.ReactNode;
  className?: string;
};

const toneClasses: Record<Tone, string> = {
  success: "text-[var(--ai-success)]",
  warning: "text-[var(--ai-warning-text)]",
  danger: "text-[var(--ai-error)]",
  info: "text-[var(--ai-accent)]",
  neutral: "text-[var(--ai-text-soft)]",
};

export function StatCard({
  label,
  value,
  delta,
  meta,
  className,
}: StatCardProps) {
  return (
    <Card className={cn("h-full", className)}>
      <CardContent className="ai-stat">
        <p className="ai-stat__label">{label}</p>
        <div className="ai-stat__value">{value}</div>
        {delta ? (
          <p
            className={cn(
              "ai-stat__delta",
              toneClasses[delta.tone ?? "neutral"],
            )}
          >
            {delta.text}
          </p>
        ) : null}
        {meta ? (
          <div className="mt-auto pt-4 border-t border-[hsl(var(--ai-border))] text-xs text-[var(--ai-text-muted)]">
            {meta}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
StatCard.displayName = "StatCard";
