import type { ExportControl } from '../types';

interface Props {
  control?: ExportControl;
}

export default function ExportControlChip({ control }: Props) {
  if (!control || !control.is_controlled) return null;

  return (
    <span
      title="수출통제 대상 품목"
      className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase font-display border border-[var(--color-accent)] text-[var(--color-accent)] bg-[var(--color-surface)]"
    >
      <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)]" aria-hidden />
      통제
    </span>
  );
}
