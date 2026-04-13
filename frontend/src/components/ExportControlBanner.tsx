import type { ExportControl } from '../types';

interface Props {
  control?: ExportControl;
}

export default function ExportControlBanner({ control }: Props) {
  if (!control) return null;

  const { is_controlled, controls, categories, note, controlled_count, total_count } = control;

  if (!is_controlled && note) {
    return (
      <div className="bg-[var(--color-paper)] border border-[var(--color-border)] px-5 py-3 flex items-center gap-3">
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-faint)]" aria-hidden />
        <span className="text-xs font-bold tracking-wide uppercase font-display text-[var(--color-muted)]">
          수출통제
        </span>
        <span className="text-sm text-[var(--color-muted)]">10자리 HSK 코드 입력 시 확인 가능</span>
      </div>
    );
  }

  if (!is_controlled) {
    return (
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] px-5 py-3 flex items-center gap-3">
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-faint)]" aria-hidden />
        <span className="text-xs font-bold tracking-wide uppercase font-display text-[var(--color-ink)]">
          수출통제
        </span>
        <span className="text-sm text-[var(--color-muted)]">해당 없음</span>
      </div>
    );
  }

  const summary =
    typeof controlled_count === 'number' && typeof total_count === 'number' && total_count > 1
      ? `총 ${total_count}개 품목 중 ${controlled_count}개가 수출통제 대상`
      : '이 품목은 전략물자 수출통제 대상입니다';

  return (
    <div className="relative bg-[var(--color-surface)] border border-[var(--color-accent)] px-5 py-4">
      <span
        className="absolute left-0 top-0 bottom-0 w-1 bg-[var(--color-accent)]"
        aria-hidden
      />
      <div className="pl-3 space-y-3">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold tracking-wide uppercase font-display text-[var(--color-accent)]">
            수출통제 대상
          </span>
          <span className="text-sm text-[var(--color-ink)]">{summary}</span>
        </div>

        {categories.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <span
                key={cat.code}
                className="px-2.5 py-1 text-xs font-mono font-bold bg-[var(--color-paper)] text-[var(--color-ink)] border border-[var(--color-accent)]"
              >
                {cat.code}. {cat.name}
              </span>
            ))}
          </div>
        )}

        {controls.length > 0 && (
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            <span className="text-xs text-[var(--color-muted)] uppercase tracking-wide font-display font-bold">
              통제번호
            </span>
            {controls.map((c) => (
              <span key={c} className="text-xs font-mono text-[var(--color-ink)]">
                {c}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
