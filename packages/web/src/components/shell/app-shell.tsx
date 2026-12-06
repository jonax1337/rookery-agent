import { MessageSquarePlusIcon, MoonIcon, SunIcon } from '@/components/icons';
import { useMemo, useState } from 'react';
import { Outlet } from 'react-router';

import { useTheme } from 'next-themes';
import {
  useAllSessionsState,
  useChatSession,
  useOrgState,
  useTasksState,
} from '@/providers/rookery-provider';
import { AppRail, MobileNav } from '@/components/shell/app-rail';
import { SiteHeader } from '@/components/shell/site-header';
import { CommandPalette, type CommandAction } from '@/components/common/command-palette';
import { useThemeColorMeta } from '@/hooks/useThemeColorMeta';

/**
 * The frame every page sits in: the icon rail on the left, the page on the
 * canvas beside it, the header at the top of the page column.
 *
 * `relative` makes the frame the containing block of every absolutely placed
 * descendant, so its `overflow-hidden` also clips the screen-reader-only
 * tables, which ignore `sr-only`'s one-pixel width and would otherwise widen
 * the page on a phone.
 *
 * `h-svh` plus `min-h-0` all the way down is not decoration: the chat thread
 * brings its own scroll container, and without a height that actually ends
 * somewhere it would grow past the viewport and take the composer with it.
 */
export function AppShell() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  // Search all loaded conversations, rather than the chat hub's 50-row
  // slice for the current counterpart. Archived conversations stay hidden.
  const allSessions = useAllSessionsState();
  const paletteSessions = useMemo(
    () => allSessions.sessions.filter((session) => !session.archived),
    [allSessions.sessions],
  );
  const { newConversation } = useChatSession();
  const org = useOrgState();
  const tasks = useTasksState();
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  useThemeColorMeta(resolvedTheme);

  const actions: CommandAction[] = [
    {
      id: 'new-chat',
      label: 'New conversation',
      icon: MessageSquarePlusIcon,
      keywords: ['chat', 'conversation', 'unterhaltung'],
      run: newConversation,
    },
    {
      id: 'theme',
      label: isDark ? 'Light theme' : 'Dark theme',
      icon: isDark ? SunIcon : MoonIcon,
      keywords: ['theme', 'light', 'dark', 'hell', 'dunkel'],
      run: () => setTheme(isDark ? 'light' : 'dark'),
    },
  ];

  return (
    <div className="relative flex h-svh overflow-hidden bg-background">
      {/* First in tab order so keyboard users can skip navigation.
          The link becomes visible on focus and targets the main element. */}
      <a
        href="#main-content"
        className="sr-only z-50 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:rounded-full focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-overlay focus:outline-2 focus:outline-offset-2 focus:outline-ring"
      >
        Skip to content
      </a>
      <AppRail className="hidden md:flex" />
      <MobileNav open={navOpen} onOpenChange={setNavOpen} />

      <div className="flex min-w-0 flex-1 flex-col md:pr-2">
        <SiteHeader onSearch={() => setPaletteOpen(true)} onOpenNav={() => setNavOpen(true)} />
        <main id="main-content" tabIndex={-1} className="flex min-h-0 flex-1 flex-col overflow-hidden outline-none">
          <Outlet />
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        actions={actions}
        sessions={paletteSessions}
        agents={org.agents}
        teams={org.teams}
        projects={org.projects}
        assignments={org.running}
        tasks={tasks.tasks}
      />
    </div>
  );
}
