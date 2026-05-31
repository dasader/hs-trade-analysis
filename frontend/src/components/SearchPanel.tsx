import { useState, useCallback, type KeyboardEvent, type ChangeEvent, type ClipboardEvent } from 'react';

interface SearchPanelProps {
  hsCodes: string[];
  startYear: number;
  endYear: number;
  onHsCodesChange: (codes: string[]) => void;
  onStartYearChange: (year: number) => void;
  onEndYearChange: (year: number) => void;
  onSearch: () => void;
  loading: boolean;
  maxHsCodes: number;
}

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 20 }, (_, i) => CURRENT_YEAR - i);

const sanitizeCode = (raw: string) => raw.replace(/\s/g, '').replace(/,/g, '');

export default function SearchPanel({
  hsCodes,
  startYear,
  endYear,
  onHsCodesChange,
  onStartYearChange,
  onEndYearChange,
  onSearch,
  loading,
  maxHsCodes,
}: SearchPanelProps) {
  const [input, setInput] = useState('');

  const addCode = useCallback(
    (raw: string) => {
      const code = sanitizeCode(raw);
      if (!code) return;
      if (hsCodes.length >= maxHsCodes) return;
      if (hsCodes.includes(code)) return;
      onHsCodesChange([...hsCodes, code]);
      setInput('');
    },
    [hsCodes, onHsCodesChange, maxHsCodes],
  );

  const addCodes = useCallback(
    (rawCodes: string[]) => {
      const newCodes: string[] = [];
      const existing = new Set(hsCodes);
      for (const raw of rawCodes) {
        const code = sanitizeCode(raw);
        if (!code) continue;
        if (existing.has(code)) continue;
        if (hsCodes.length + newCodes.length >= maxHsCodes) break;
        existing.add(code);
        newCodes.push(code);
      }
      if (newCodes.length > 0) {
        onHsCodesChange([...hsCodes, ...newCodes]);
      }
      setInput('');
    },
    [hsCodes, onHsCodesChange, maxHsCodes],
  );

  const removeCode = useCallback(
    (code: string) => {
      onHsCodesChange(hsCodes.filter((c) => c !== code));
    },
    [hsCodes, onHsCodesChange],
  );

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addCode(input);
    }
    if (e.key === 'Backspace' && !input && hsCodes.length > 0) {
      removeCode(hsCodes[hsCodes.length - 1]);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val.includes(',')) {
      addCodes(val.split(','));
    } else {
      setInput(val);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (pasted.includes(',')) {
      e.preventDefault();
      addCodes(pasted.split(','));
    }
  };

  const clearAll = () => {
    onHsCodesChange([]);
    setInput('');
  };

  return (
    <div className="border-b border-[var(--color-border)] pb-8">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        {/* HS Code tag input */}
        <div className="flex-1">
          <label className="block text-[11px] font-semibold tracking-wider text-[var(--color-faint)] uppercase mb-2">
            HS 코드
          </label>
          <div
            className="flex flex-wrap items-center gap-1.5 min-h-[44px] px-3 py-2 border border-[var(--color-border)] bg-[var(--color-surface)] focus-within:border-[var(--color-ink)] transition-colors"
          >
            {hsCodes.map((code) => (
              <span
                key={code}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-sm font-mono font-semibold bg-[var(--color-paper)] text-[var(--color-ink)] border border-[var(--color-border)]"
              >
                {code}
                <button
                  type="button"
                  onClick={() => removeCode(code)}
                  className="ml-0.5 w-4 h-4 flex items-center justify-center hover:text-[var(--color-accent)] text-[var(--color-faint)] transition-colors text-xs leading-none"
                  aria-label={`${code} 삭제`}
                >
                  &times;
                </button>
              </span>
            ))}
            <input
              type="text"
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder={hsCodes.length === 0 ? 'HS 코드 입력 (Enter로 추가)' : hsCodes.length >= maxHsCodes ? `최대 ${maxHsCodes}개` : '추가 입력...'}
              disabled={hsCodes.length >= maxHsCodes}
              className="flex-1 min-w-[140px] py-1 bg-transparent outline-none text-sm placeholder:text-[var(--color-faint)]/50 font-mono disabled:cursor-not-allowed"
            />
            {hsCodes.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="ml-1 px-2 py-1 text-xs font-medium text-[var(--color-faint)] hover:text-[var(--color-accent)] transition-colors whitespace-nowrap"
                aria-label="전체 삭제"
              >
                전체 삭제
              </button>
            )}
          </div>
          <p className="mt-1.5 text-xs text-[var(--color-faint)]">
            Enter 또는 쉼표(,)로 구분 &middot; 최대 {maxHsCodes}개 &middot; {hsCodes.length}/{maxHsCodes}
          </p>
        </div>

        {/* Year range */}
        <div className="flex gap-3 items-end shrink-0">
          <div>
            <label className="block text-[11px] font-semibold tracking-wider text-[var(--color-faint)] uppercase mb-2">
              시작 연도
            </label>
            <select
              value={startYear}
              onChange={(e) => onStartYearChange(Number(e.target.value))}
              className="h-[44px] px-3 border border-[var(--color-border)] bg-[var(--color-surface)] text-sm font-semibold text-[var(--color-ink)] focus:border-[var(--color-ink)] transition-colors outline-none cursor-pointer"
            >
              {YEARS.map((y) => (
                <option key={y} value={y} disabled={y > endYear}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <span className="h-[44px] flex items-center text-[var(--color-faint)] font-light">&ndash;</span>
          <div>
            <label className="block text-[11px] font-semibold tracking-wider text-[var(--color-faint)] uppercase mb-2">
              종료 연도
            </label>
            <select
              value={endYear}
              onChange={(e) => onEndYearChange(Number(e.target.value))}
              className="h-[44px] px-3 border border-[var(--color-border)] bg-[var(--color-surface)] text-sm font-semibold text-[var(--color-ink)] focus:border-[var(--color-ink)] transition-colors outline-none cursor-pointer"
            >
              {YEARS.map((y) => (
                <option key={y} value={y} disabled={y < startYear}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {/* Search button */}
          <button
            type="button"
            onClick={onSearch}
            disabled={loading || hsCodes.length === 0}
            className="h-[44px] px-7 text-sm font-bold text-white bg-[var(--color-ink)] hover:bg-[var(--color-ink-light)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors active:scale-[0.98]"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                  <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-75" />
                </svg>
                분석 중
              </span>
            ) : (
              '조회'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
