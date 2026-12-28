import {
  House,
  Dumbbell,
  CalendarDays,
  ChartNoAxesCombined,
  Settings,
} from "lucide-react";
const tabs = {
  Home: House,
  Workout: Dumbbell,
  History: CalendarDays,
  Progress: ChartNoAxesCombined,
  Settings,
};
export type Page = keyof typeof tabs;
export function Nav({ page, go }: { page: Page; go: (page: Page) => void }) {
  return (
    <nav>
      <div className="flex mx-auto max-w-2xl">
        {(Object.keys(tabs) as Page[]).map((name) => {
          const Icon = tabs[name];
          return (
            <button
              key={name}
              aria-current={name === page ? "page" : undefined}
              onClick={() => go(name)}
            >
              <Icon size={22} />
              {name}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
