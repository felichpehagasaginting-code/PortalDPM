import { REGULATION_LEVEL_LABELS } from '@/lib/constants';

/**
 * 5 vertical bars (4x16px, 3px gap). Level 1 (AD/ART) fills all 5 bars;
 * Level 5 (Keputusan Ketua Umum) fills 1 bar.
 */
export function LevelGlyph({ level }: { level: 1 | 2 | 3 | 4 | 5 }) {
  const filledCount = 6 - level;
  const label = REGULATION_LEVEL_LABELS[level];

  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="inline-flex items-end gap-[3px]" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((idx) => (
          <span
            key={idx}
            className={`block h-4 w-1 rounded-[1px] ${
              idx <= filledCount ? 'bg-[var(--pelepah)]' : 'bg-[var(--garis)]'
            }`}
          />
        ))}
      </span>
      <span className="text-[0.875rem] font-medium text-[var(--redam)]">{label}</span>
    </span>
  );
}
