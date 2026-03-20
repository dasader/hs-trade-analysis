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
    <div className="bg-white rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.08),0_8px_32px_rgba(0,0,0,0.04)] p-5">
      <div className="flex items-center gap-3 mb-3">
        <h3 className="text-sm font-bold text-slate-700 tracking-wide whitespace-nowrap">
          <span className="inline-block w-2 h-2 rounded-full bg-amber-500 mr-2 -translate-y-px" />
          국가 필터
        </h3>
        <div className="h-px flex-1 bg-slate-100" />
      </div>
      <div className="flex flex-wrap gap-2">
        {allGroups.map((group) => {
          const isActive = group === activeGroup;
          const isContinent = continents.includes(group);
          const isBloc = blocs.includes(group);

          let baseStyle = 'border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-700';
          let activeStyle = 'border-sky-500 bg-gradient-to-r from-[#0f2b5b] to-[#1a3f7a] text-white shadow-md';

          if (!isActive && isContinent) {
            baseStyle = 'border-emerald-200 text-emerald-600 hover:bg-emerald-50';
          } else if (!isActive && isBloc) {
            baseStyle = 'border-indigo-200 text-indigo-600 hover:bg-indigo-50';
          }

          return (
            <button
              key={group}
              type="button"
              onClick={() => onGroupChange(group)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                isActive ? activeStyle : baseStyle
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
