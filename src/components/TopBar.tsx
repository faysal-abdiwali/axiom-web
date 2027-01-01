import { Shuffle } from 'lucide-react';

export type ActiveTab = 'browse' | 'compose' | 'search' | 'tree' | 'chat' | 'tools';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onRandomCoordinate: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'browse', label: 'Browse' },
  { id: 'compose', label: 'Compose' },
  { id: 'search', label: 'Search' },
  { id: 'tree', label: 'Logic Tree' },
  { id: 'chat', label: 'Chat' },
  { id: 'tools', label: 'Lexicon & Export' },
];

export function TopBar({ activeTab, onSelectTab, onRandomCoordinate }: TopBarProps) {
  return (
    <header className="border-b border-[#23272F] bg-[#0F1114]">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-x-8 gap-y-2.5 px-4 py-3.5 sm:px-6 md:flex-nowrap md:py-4">
        <a
          href="#browse"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('browse');
          }}
          className="font-serif text-xl font-semibold tracking-tight text-[#ECE8DF] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C29B61]"
        >
          BabelLogic
        </a>

        <nav
          aria-label="Primary navigation"
          className="order-3 flex w-full flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#1D2027] pt-2.5 md:order-2 md:w-auto md:flex-nowrap md:gap-6 md:border-t-0 md:pt-0"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 text-[13px] sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#C29B61] ${
                  isActive
                    ? 'text-[#ECE8DF]'
                    : 'text-[#8C877E] hover:text-[#ECE8DF]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#C29B61] md:-bottom-[17px]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="order-2 shrink-0 md:order-3">
          <button
            type="button"
            onClick={onRandomCoordinate}
            className="inline-flex items-center gap-2 border border-[#2C313A] bg-[#14171B] px-3.5 py-1.5 text-xs font-medium text-[#D6D1C7] hover:border-[#C29B61]/70 hover:text-[#ECE8DF] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C29B61]"
          >
            <Shuffle className="h-3.5 w-3.5 text-[#C29B61]" aria-hidden="true" />
            Random Page
          </button>
        </div>
      </div>
    </header>
  );
}
