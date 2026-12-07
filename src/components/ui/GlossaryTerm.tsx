'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

export function GlossaryTerm({
  children,
  definition,
}: {
  children: ReactNode;
  definition: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const rootRef = useRef<HTMLSpanElement>(null);
  const popRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;

    // Keep the note inside the viewport when the trigger sits near an edge.
    const pop = popRef.current;
    if (pop) {
      pop.style.left = '0';
      const rect = pop.getBoundingClientRect();
      const overflowRight = rect.right - (window.innerWidth - 16);
      if (overflowRight > 0) {
        pop.style.left = `-${Math.min(overflowRight, rect.left - 16)}px`;
      }
    }

    function handlePointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <span className="glossary" ref={rootRef}>
      <button
        type="button"
        className="glossary-trigger"
        aria-expanded={open}
        aria-controls={id}
        aria-describedby={id}
        onClick={() => setOpen((value) => !value)}
      >
        {children}
        <span aria-hidden="true" className="glossary-mark">
          ?
        </span>
      </button>
      <span id={id} ref={popRef} role="note" hidden={!open} className="glossary-pop">
        {definition}
      </span>
    </span>
  );
}
