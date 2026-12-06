import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';

import { AudioLinesIcon, FeatherIcon, PlusIcon, type IconComponent } from '@/components/icons';
import { NAV_GROUPS, navItems, type NavGroup, type RouteMeta } from '@/lib/nav';
import { formatNumber } from '@/lib/stats';
import { cn } from '@/lib/utils';
import { useAllSessionsState, useChatSession, useTasksState } from '@/providers/rookery-provider';
import { NavStatus } from '@/components/shell/nav-status';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface NavEntry {
  title: string;
  url: string;
  icon: IconComponent;
  isActive: boolean;
  /** A count worth a bubble on the icon: something running right now. */
  badge?: number;
  /** What the entry holds, said in its tooltip and to screen readers. */
  detail?: string;
}

interface NavSection {
  id: NavGroup;
  label: string;
  entries: NavEntry[];
}

/**
 * The navigation as the rail and the phone sheet both draw it: one section per
 * labelled group of `ROUTE_META`, plus Settings on its own.
 *
 * Only live work earns a bubble on the icon - a task that is running. The
 * number of conversations is a size, not news, so it is said in the tooltip
 * instead of sitting on the icon all day. Every figure is one the app holds;
 * the conversation list is capped by the server, so its count says "at least".
 */
function useNavSections(): { sections: NavSection[]; settings: NavEntry } {
  const { pathname } = useLocation();
  const tasks = useTasksState();
  const { sessions, capped } = useAllSessionsState();
  const openConversations = sessions.filter((session) => !session.archived).length;
  const runningTasks = tasks.countByStatus.running;

  const details: Record<string, string> = {};
  if (openConversations > 0) {
    details['/chats'] = (capped ? 'at least ' : '') + formatNumber(openConversations) + ' open';
  }
  if (runningTasks > 0) details['/tasks'] = formatNumber(runningTasks) + ' running, subtasks not included';

  const entry = (meta: RouteMeta): NavEntry => {
    const detail = details[meta.path];
    return {
      title: meta.navLabel ?? meta.label,
      url: meta.redirect ?? meta.path,
      icon: meta.icon ?? FeatherIcon,
      isActive: isActive(pathname, meta.path),
      ...(meta.path === '/tasks' && runningTasks > 0 ? { badge: runningTasks } : {}),
      ...(detail ? { detail } : {}),
    };
  };

  const sections = NAV_GROUPS.flatMap((group) =>
    group.label === null ? [] : [{ id: group.id, label: group.label, entries: navItems(group.id).map(entry) }],
  );
  const [settingsMeta] = navItems('secondary');
  if (!settingsMeta) throw new Error('ROUTE_META has no secondary entry for Settings');
  return { sections, settings: entry(settingsMeta) };
}

/**
 * The desktop navigation: a column of round icons on a white pill, floating
 * on the canvas beside the page.
 *
 * Top to bottom it reads brand, the one thing to start (a new conversation),
 * the places to go, and at the foot who is answering - the assistant's avatar
 * with the connection and provider menu behind it. Labels live in tooltips; the
 * current page is the one solid circle in the foreground colour, so sunflower
 * stays reserved for starting something.
 */
export function AppRail({ className }: { className?: string }) {
  const { sections, settings } = useNavSections();
  const { newConversation } = useChatSession();

  return (
    <nav
      aria-label="Main"
      // Below 860 px of height a mouse-driven rail packs tighter, so Settings stays in view
      // instead of scrolling out of the pill; touch keeps its 44 px targets.
      className={cn(
        'flex h-full w-22 shrink-0 flex-col items-center gap-3 py-4 [@media(max-height:860px)_and_(pointer:fine)]:gap-2',
        className,
      )}
    >
      <Link
        to="/dashboard"
        aria-label="Rookery, overview"
        className="grid size-12 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        <img src="/mark-small.svg" alt="" className="size-9 dark:hidden" />
        <img src="/mark-small-light.svg" alt="" className="hidden size-9 dark:block" />
      </Link>

      <RailTooltip label="New conversation">
        <Button
          size="icon-lg"
          onClick={newConversation}
          aria-label="New conversation"
          className="bg-sun text-sun-foreground hover:bg-sun-hover"
        >
          <PlusIcon className="size-5" />
        </Button>
      </RailTooltip>

      <div className="flex min-h-0 w-16 flex-1 flex-col items-center gap-1 overflow-y-auto rounded-full bg-card px-1.5 py-2 shadow-card [scrollbar-width:none]">
        {sections.map((section, index) => (
          <ul key={section.id} aria-label={section.label} className="flex flex-col items-center gap-1">
            {index > 0 && <li aria-hidden="true" className="my-1 h-px w-6 bg-border" />}
            {section.entries.map((item) => (
              <li key={item.url}>
                <RailLink item={item} />
              </li>
            ))}
          </ul>
        ))}
        <div className="mt-auto pt-2">
          <RailLink item={settings} />
        </div>
      </div>

      <RailTooltip label="Voice">
        <Button asChild variant="outline" size="icon-lg" aria-label="Voice">
          <Link to="/voice">
            <AudioLinesIcon className="size-5" />
          </Link>
        </Button>
      </RailTooltip>
      <NavStatus />
    </nav>
  );
}

function RailLink({ item }: { item: NavEntry }) {
  const label = item.detail ? item.title + ', ' + item.detail : item.title;
  return (
    <RailTooltip label={label}>
      <Link
        to={item.url}
        aria-label={label}
        aria-current={item.isActive ? 'page' : undefined}
        className={cn(
          'relative grid size-11 place-items-center rounded-full outline-none [@media(max-height:860px)_and_(pointer:fine)]:size-9 focus-visible:ring-3 focus-visible:ring-ring/40',
          item.isActive
            ? 'bg-foreground text-background'
            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
        )}
      >
        <item.icon className="size-5" />
        {item.badge !== undefined && <CountBubble value={item.badge} />}
      </Link>
    </RailTooltip>
  );
}

function RailTooltip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

/** A small count pinned to an icon's corner; the tooltip or label says what it counts. */
export function CountBubble({ value, tone = 'sun' }: { value: number; tone?: 'sun' | 'alert' }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'numeric pointer-events-none absolute -top-0.5 -right-0.5 grid h-[1.125rem] min-w-[1.125rem] place-items-center rounded-full px-1 text-[0.625rem] font-semibold ring-2 ring-card',
        tone === 'alert' ? 'bg-destructive text-white dark:text-rookery-ink' : 'bg-sun text-sun-foreground',
      )}
    >
      {value > 99 ? '99+' : value}
    </span>
  );
}

/**
 * The same navigation for a phone, where there is no room for a rail: a sheet
 * from the left with labels and section headings, opened from the header.
 */
export function MobileNav({ open, onOpenChange }: { open: boolean; onOpenChange(open: boolean): void }) {
  const { sections, settings } = useNavSections();
  const { newConversation } = useChatSession();
  const close = () => onOpenChange(false);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-72 gap-0">
        <SheetHeader className="pb-2">
          <SheetTitle>
            <img src="/logo.svg" alt="Rookery" className="h-7 w-auto dark:hidden" />
            <img src="/logo-light.svg" alt="Rookery" className="hidden h-7 w-auto dark:block" />
          </SheetTitle>
          <SheetDescription className="sr-only">Open app pages and sections.</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-3 pb-3">
          <div className="flex gap-2 px-2">
            <Button
              className="flex-1 bg-sun text-sun-foreground hover:bg-sun-hover"
              onClick={() => {
                newConversation();
                close();
              }}
            >
              <PlusIcon data-icon="inline-start" />
              New conversation
            </Button>
            <Button asChild variant="outline" size="icon" aria-label="Voice">
              <Link to="/voice" onClick={close}>
                <AudioLinesIcon />
              </Link>
            </Button>
          </div>
          {sections.map((section) => (
            <section key={section.id} aria-label={section.label}>
              <h2 className="px-3 pb-1 text-xs font-medium text-muted-foreground">{section.label}</h2>
              <ul className="flex flex-col gap-0.5">
                {section.entries.map((item) => (
                  <li key={item.url}>
                    <SheetLink item={item} onNavigate={close} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <div className="mt-auto flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <SheetLink item={settings} onNavigate={close} />
            </div>
            <NavStatus side="top" />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function SheetLink({ item, onNavigate }: { item: NavEntry; onNavigate(): void }) {
  return (
    <Link
      to={item.url}
      onClick={onNavigate}
      aria-current={item.isActive ? 'page' : undefined}
      className={cn(
        'flex h-11 items-center gap-3 rounded-full px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/40',
        item.isActive ? 'bg-foreground text-background' : 'hover:bg-muted',
      )}
    >
      <item.icon className="size-5 shrink-0" />
      <span className="min-w-0 flex-1 truncate">{item.title}</span>
      {item.detail && (
        <span className={cn('truncate text-xs', item.isActive ? 'text-background/80' : 'text-muted-foreground')}>
          {item.detail}
        </span>
      )}
    </Link>
  );
}

/**
 * Which entry the current URL belongs to.
 *
 * A section owns its whole subtree, so an agent's page keeps "Organization" lit.
 * "Conversations" additionally owns the chat hub (`/` and `/c/<id>`): an open
 * conversation has no entry of its own and would otherwise leave the
 * navigation showing nothing at all.
 */
function isActive(pathname: string, path: string): boolean {
  if (path === '/chats') {
    return pathname === '/chats' || pathname === '/' || pathname.startsWith('/c/');
  }
  return pathname === path || pathname.startsWith(path + '/');
}
