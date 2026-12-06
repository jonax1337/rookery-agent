import { ExternalLinkIcon } from '@/components/icons';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { GROUPS, SECTIONS, type SectionMeta } from './sections';

export function SettingsSidebar({
  activeSlug,
  onSelect,
}: {
  activeSlug: string;
  onSelect(entry: SectionMeta): void;
}) {
  return (
    <nav aria-label="Settings sections" className="hidden w-60 shrink-0 flex-col gap-4 overflow-y-auto border-r border-border bg-muted/50 p-3 md:flex">
      <span className="px-3 pt-2 text-base font-semibold">Settings</span>
      {GROUPS.map((group) => (
        <section key={group.label} aria-label={group.label}>
          <h3 className="px-3 pb-1 text-xs font-medium text-muted-foreground">{group.label}</h3>
          <ul className="flex flex-col gap-0.5">
            {group.sections.map((entry) => {
              const active = entry.slug === activeSlug;
              return (
                <li key={entry.slug}>
                  <button
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => onSelect(entry)}
                    className={cn(
                      'flex h-9 w-full items-center gap-2.5 rounded-full px-3 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40 [&>svg]:size-4 [&>svg]:shrink-0',
                      active ? 'bg-foreground font-medium text-background' : 'hover:bg-foreground/6',
                    )}
                  >
                    <entry.icon />
                    <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                    {entry.href ? <ExternalLinkIcon className="size-3.5 opacity-80" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </nav>
  );
}

/** The sidebar is hidden on a phone; this select takes its place. */
export function SectionSelect({
  activeSlug,
  onSelect,
}: {
  activeSlug: string;
  onSelect(entry: SectionMeta): void;
}) {
  const selectSlug = (slug: string): void => {
    const entry = SECTIONS.find((item) => item.slug === slug);
    if (entry) onSelect(entry);
  };

  return (
    <Select value={activeSlug} onValueChange={selectSlug}>
      <SelectTrigger className="w-full md:hidden" aria-label="Settings section"><SelectValue /></SelectTrigger>
      <SelectContent>
        {GROUPS.map((group) => (
          <SelectGroup key={group.label}>
            <SelectLabel>{group.label}</SelectLabel>
            {group.sections.map((entry) => (
              <SelectItem key={entry.slug} value={entry.slug}>{entry.label}</SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}
