import { useState, useCallback, type KeyboardEvent, type ChangeEvent } from 'react';

interface SearchPanelProps {
  hsCodes: string[];
  startYear: number;
  endYear: number;
  onHsCodesChange: (codes: string[]) => void;
  onStartYearChange: (year: number) => void;
  onEndYearChange: (year: number) => void;
  onSearch: () => void;
  loading: boolean;
}

const CURRENT_YEAR = 2025;
const YEARS = Array.from({ length: 20 }, (_, i) => CURRENT_YEAR - i);

export default function SearchPanel({
  hsCodes,
  startYear,
  endYear,
  onHsCodesChange,
  onStartYearChange,
  onEndYearChange,
  onSearch,
  loading,
}: SearchPanelProps) {
  const [input, setInput] = useState('');

  const addCode = useCallback(
    (raw: string) => {
      const code = raw.replace(/\s/g, '').replace(/,/g, '');
      if (!code) return;
      if (hsCodes.length >= 20) return;
      if (hsCodes.includes(code)) return;
      onHsCodesChange([...hsCodes, code]);
      setInput('');
    },
    [hsCodes, onHsCodesChange],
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
      val.split(',').forEach((part) => addCode(part));
    } else {
      setInput(val);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.08),0_8px_32px_rgba(0,0,0,0.04)] p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
        {/* HS Code tag input */}
        <div className="flex-1">
          <label className="block text-xs font-semibold tracking-wider text-slate-400 uppercase mb-2">
            HS 코드
          </label>
          <div
            className="flex flex-wrap items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/60 focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-100 transition-all"
          >
            {hsCodes.map((code) => (
              <span
                key={code}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-sm font-mono font-semibold bg-gradient-to-r from-sky-50 to-indigo-50 text-slate-700 border border-sky-200/60"
              >
                {code}
                <button
                  type="button"
                  onClick={() => removeCode(code)}
                  className="ml-0.5 w-4 h-4 flex items-center justify-center rounded-full hover:bg-red-100 hover:text-red-500 text-slate-400 transition-colors text-xs leading-none"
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
              placeholder={hsCodes.length === 0 ? 'HS 코드 입력 (Enter로 추가)' : hsCodes.length >= 20 ? '최대 20개' : '추가 입력...'}
              disabled={hsCodes.length >= 20}
              className="flex-1 min-w-[140px] py-1 bg-transparent outline-none text-sm placeholder:text-slate-300 font-mono disabled:cursor-not-allowed"
            />
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Enter 또는 쉼표(,)로 구분 &middot; 최대 20개 &middot; {hsCodes.length}/20
          </p>
        </div>

        {/* Year range */}
        <div className="flex gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold tracking-wider text-slate-400 uppercase mb-2">
              시작 연도
            </label>
            <select
              value={startYear}
              onChange={(e) => onStartYearChange(Number(e.target.value))}
              className="h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50/60 text-sm font-semibold text-slate-700 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 transition-all outline-none cursor-pointer"
            >
              {YEARS.map((y) => (
                <option key={y} value={y} disabled={y > endYear}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <span className="pb-3 text-slate-300 font-light">&ndash;</span>
          <div>
            <label className="block text-xs font-semibold tracking-wider text-slate-400 uppercase mb-2">
              종료 연도
            </label>
            <select
              value={endYear}
              onChange={(e) => onEndYearChange(Number(e.target.value))}
              className="h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50/60 text-sm font-semibold text-slate-700 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 transition-all outline-none cursor-pointer"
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
            className="h-[44px] px-7 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#0f2b5b] to-[#1a3f7a] hover:from-[#1a3f7a] hover:to-[#2554a0] disabled:opacity-40 disabled:cursor-not-allowed shadow-md hover:shadow-lg transition-all active:scale-[0.98]"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                  <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-75" />
                </svg>
                분석 중...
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
