interface GroupFilterProps {
  continents: string[];
  blocs: string[];
  activeGroup: string;
  onGroupChange: (group: string) => void;
}

export default function GroupFilter({
  continents,
  blocs,
  activeGroup,
  onGroupChange,
}: GroupFilterProps) {
  const allGroups = ['전체', ...continents, ...blocs];

  return (
    <div className="border-b border-[var(--color-border)] pb-5">
      <h3 className="text-xs font-bold text-[var(--color-ink)] tracking-wide uppercase font-display mb-3">
        국가 필터
      </h3>
      <div className="flex flex-wrap gap-1.5">
        {allGroups.map((group) => {
          const isActive = group === activeGroup;

          return (
            <button
              key={group}
              type="button"
              onClick={() => onGroupChange(group)}
              className={`px-3 py-1.5 text-xs font-semibold border transition-colors ${
                isActive
                  ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-white'
                  : 'border-[var(--color-border)] text-[var(--color-muted)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]'
              }`}
            >
              {group}
            </button>
          );
        })}
      </div>
    </div>
  );
}
