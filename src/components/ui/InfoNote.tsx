import type { ReactNode } from 'react';

export function InfoNote({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details className="info-note" open={defaultOpen || undefined}>
      <summary>
        <span aria-hidden="true" className="info-note-badge">
          i
        </span>
        <span className="info-note-title">{title}</span>
        <span aria-hidden="true" className="info-note-action">
          +
        </span>
      </summary>
      <div className="info-note-body">{children}</div>
    </details>
  );
}
