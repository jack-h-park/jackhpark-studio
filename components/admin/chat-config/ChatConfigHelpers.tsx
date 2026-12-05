import { FiChevronDown } from "@react-icons/all-files/fi/FiChevronDown";
import * as React from "react";
import { useState } from "react";

import {
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type CollapsibleSectionProps = {
  label: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
};

export function CollapsibleSection({
  label,
  defaultOpen = false,
  children,
  className,
}: CollapsibleSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={cn("space-y-3", className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="group flex w-full items-center gap-1.5 text-left"
        aria-expanded={open}
      >
        <span className="t-eyebrow text-[color:var(--ai-text-muted)] opacity-70 transition-opacity group-hover:opacity-100">
          {label}
        </span>
        <FiChevronDown
          aria-hidden="true"
          size={11}
          className={cn(
            "text-[color:var(--ai-text-muted)] opacity-60 transition-transform group-hover:opacity-100",
            open && "rotate-180",
          )}
        />
      </button>
      {open && children}
    </div>
  );
}

export type ConfigBoxProps = {
  className?: string;
  children: React.ReactNode;
} & React.HTMLAttributes<HTMLDivElement>;

export function ConfigBox({ className, children, ...props }: ConfigBoxProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[var(--ai-role-border-muted)] bg-[var(--ai-role-surface-1)] p-4",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export type ChatConfigCardContentProps = React.HTMLAttributes<HTMLDivElement>;

export function ChatConfigCardContent({
  className,
  children,
  ...props
}: ChatConfigCardContentProps) {
  return (
    <CardContent className={cn("px-5 py-4", className)} {...props}>
      {children}
    </CardContent>
  );
}

export type ChatConfigSectionProps = {
  label: string;
  title: string;
  description?: React.ReactNode;
  advancedContent?: React.ReactNode;
  divider?: boolean;
} & React.HTMLAttributes<HTMLElement>;

export function ChatConfigSection({
  label,
  title,
  description,
  advancedContent,
  divider = false,
  className,
  children,
  ...props
}: ChatConfigSectionProps) {
  return (
    <section
      className={cn(
        "space-y-4 rounded-2xl border border-[var(--ai-role-border-muted)] bg-[var(--ai-role-surface-0)] px-6 py-6 shadow-sm",
        "mt-10 first:mt-0",
        className,
      )}
      {...props}
    >
      <div className="space-y-1">
        <p className="t-eyebrow text-[color:var(--ai-text-muted)]">{label}</p>
        <h2 className="t-h2 text-[var(--ai-text-strong)]">{title}</h2>
        {description && (
          <p className="text-sm text-[var(--ai-text-muted)] leading-snug">
            {description}
          </p>
        )}
      </div>
      {advancedContent && (
        <>
          <div className="border-t border-[var(--ai-role-border-muted)]" />
          <div>{advancedContent}</div>
        </>
      )}
      {divider && (
        <div className="border-b border-[var(--ai-role-border-muted)]" />
      )}
      <div className={cn("space-y-5", divider ? "pt-4" : "mt-2")}>
        {children}
      </div>
    </section>
  );
}

export type ChatConfigCardHeaderProps = {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  status?: React.ReactNode;
} & React.HTMLAttributes<HTMLDivElement>;

export function ChatConfigCardHeader({
  icon,
  title,
  description,
  status,
  className,
  ...props
}: ChatConfigCardHeaderProps) {
  return (
    <CardHeader
      className={cn(
        "flex flex-col gap-2 border-b border-[var(--ai-role-border-muted)] pb-3",
        className,
      )}
      {...props}
    >
      <div className="flex items-start justify-between gap-3">
        <CardTitle icon={icon}>{title}</CardTitle>
        <div className="min-w-[5.5rem] text-right">
          {/* copy-exempt: invisible layout spacer, never shown or announced */}
          {status ?? <span className="invisible">placeholder</span>}
        </div>
      </div>
      {description && <CardDescription>{description}</CardDescription>}
    </CardHeader>
  );
}

export type ToggleRowProps = {
  label: React.ReactNode;
  description?: React.ReactNode;
  control: React.ReactNode;
} & React.HTMLAttributes<HTMLDivElement>;

export function ToggleRow({
  label,
  description,
  control,
  className,
  ...props
}: ToggleRowProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 rounded-2xl border border-[var(--ai-role-border-muted)] bg-[var(--ai-role-surface-1)] p-4",
        className,
      )}
      {...props}
    >
      <div className="space-y-1 max-w-[min(26rem,100%)]">
        <p className="t-h3 text-[var(--ai-text-strong)] leading-snug truncate">
          {label}
        </p>
        {description && (
          <p className="text-sm text-[var(--ai-text-muted)] leading-relaxed">
            {description}
          </p>
        )}
      </div>
      <div className="flex-shrink-0 flex min-w-[3.5rem] items-center justify-end">
        {control}
      </div>
    </div>
  );
}
