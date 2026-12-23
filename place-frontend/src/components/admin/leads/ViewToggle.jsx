import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";

const OPTIONS = [
  { value: "table", label: "Lista", icon: "list" },
  { value: "kanban", label: "Quadro", icon: "columns" },
];

export function ViewToggle({ value, onChange }) {
  return (
    <div role="group" aria-label="Alternar visualização" className="inline-flex rounded-xl border border-line p-0.5">
      {OPTIONS.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex h-11 cursor-pointer items-center gap-2 rounded-md px-3.5 text-[15px] transition-colors",
              active ? "bg-gold/15 text-gold" : "text-ink-2 hover:text-ink",
            )}
          >
            <Icon name={option.icon} className="size-4" />
            {option.label}
          </button>
        );
      })}
    </div>
  );
}