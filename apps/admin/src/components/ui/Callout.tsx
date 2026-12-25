import type { ReactNode } from 'react';

export type CalloutTone = 'info' | 'warning' | 'success' | 'danger' | 'neutral';

const toneClasses: Record<CalloutTone, string> = {
  info: 'border-info bg-accent/5',
  warning: 'border-warning bg-warning/5',
  success: 'border-success bg-success/5',
  danger: 'border-danger bg-danger/5',
  neutral: 'border-border bg-surface',
};

export function Callout({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: ReactNode;
  tone?: CalloutTone;
  className?: string;
}) {
  return (
    <div className={`rounded border p-2 ${toneClasses[tone]} ${className}`}>{children}</div>
  );
}
