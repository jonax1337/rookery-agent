import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';

import { ArrowLeftIcon, BellIcon, MenuIcon, SearchIcon } from '@/components/icons';
import { useBreadcrumbs } from '@/lib/nav';
import { formatNumber } from '@/lib/stats';
import { useConfig, useConnection, useNotificationState } from '@/providers/rookery-provider';
import { CountBubble } from '@/components/shell/app-rail';
import { CONNECTION_LABEL, connectionStatus } from '@/components/shell/connection-status';
import { usePageMetaValue } from '@/components/shell/page-meta';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface SiteHeaderProps {
  /** Opens the command palette the shell owns. */
  onSearch(): void;
  /** Opens the navigation sheet on screens too narrow for the rail. */
  onOpenNav(): void;
}

/**
 * The top of every page: where you are, in large type, and the few things
 * reachable from anywhere - search, notifications - as round controls on the
 * right.
 *
 * The page's name is the one level-one heading in the app; the ancestors above
 * it are links back up. Losing the connection shows as a badge beside the
 * title rather than a banner, so the layout never shifts.
 */
export function SiteHeader({ onSearch, onOpenNav }: SiteHeaderProps) {
  const { connected, offline } = useConnection();
  const { assistantName } = useConfig();
  const notifications = useNotificationState();
  const { title, breadcrumb, actions } = usePageMetaValue();
  const { pathname } = useLocation();

  // `ROUTE_META` knows every chain; a page overrides only the leaf it alone
  // knows (a conversation title, an agent's name) or, rarely, the whole chain.
  const fallback = useBreadcrumbs(title);
  const crumbs = breadcrumb ?? fallback;
  const leaf = crumbs[crumbs.length - 1]?.label;
  const ancestors = crumbs.slice(0, -1);
  const parent = ancestors.slice().reverse().find((crumb) => crumb.to && crumb.to !== pathname);

  useEffect(() => {
    document.title = leaf ? leaf + ' · ' + assistantName : assistantName;
  }, [assistantName, leaf]);

  /*
   * Two things this header is the only one who can say out loud.
   *
   * A route change in a single page app is silent: the document title moves,
   * the focus does not, and nothing in the page announces itself. A change of
   * connection is just as silent - the badge below appears and disappears
   * without a word. Both are live regions rather than moved focus, because
   * moving the focus on every navigation would fight the chat composer for it.
   *
   * Both start empty on purpose: a region that mounts with text in it gets
   * read out at page load, which is exactly the noise nobody asked for.
   */
  const [routeMessage, setRouteMessage] = useState('');
  const lastPath = useRef(pathname);
  const lastLeaf = useRef(leaf);
  useEffect(() => {
    if (lastPath.current === pathname && lastLeaf.current === leaf) return;
    lastPath.current = pathname;
    lastLeaf.current = leaf;
    setRouteMessage(leaf ? leaf + ' opened' : '');
  }, [leaf, pathname]);

  const status = connectionStatus(connected, offline);
  const [connectionMessage, setConnectionMessage] = useState('');
  const lastStatus = useRef(status);
  useEffect(() => {
    if (lastStatus.current === status) return;
    lastStatus.current = status;
    setConnectionMessage(CONNECTION_LABEL[status]);
  }, [status]);

  const unread = notifications.unreadCount;
  const bellLabel = unread > 0 ? 'Notifications, ' + formatNumber(unread) + ' unread' : 'Notifications';

  return (
    <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-3 px-4 pt-4 pb-2 md:pt-6 lg:px-6">
      <Button variant="outline" size="icon" className="md:hidden" onClick={onOpenNav} aria-label="Open navigation">
        <MenuIcon />
      </Button>
      {parent?.to ? (
        <Button variant="ghost" size="icon" className="shrink-0 sm:hidden" asChild>
          <Link to={parent.to} aria-label={'Back: ' + parent.label}>
            <ArrowLeftIcon />
          </Link>
        </Button>
      ) : null}

      <div className="min-w-0 flex-1">
        {ancestors.length > 0 && (
          <nav aria-label="Breadcrumb" className="hidden sm:block">
            <ol className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
              {ancestors.map((crumb, index) => (
                <Fragment key={crumb.label + index}>
                  {index > 0 && <li aria-hidden="true">/</li>}
                  <li className="min-w-0 truncate">
                    {crumb.to ? (
                      <Link to={crumb.to} className="rounded-sm outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40">
                        {crumb.label}
                      </Link>
                    ) : (
                      crumb.label
                    )}
                  </li>
                </Fragment>
              ))}
            </ol>
          </nav>
        )}
        <div className="flex min-w-0 items-center gap-3">
          <h1 className="min-w-0 truncate text-2xl leading-tight md:text-[1.875rem]">{leaf}</h1>
          {!connected && <Badge variant="destructive">Disconnected</Badge>}
        </div>
      </div>

      <div className="sr-only" role="status" aria-live="polite">
        {connectionMessage}
      </div>
      <div className="sr-only" role="status" aria-live="polite">
        {routeMessage}
      </div>

      {/*
        Page actions sit between the title and the global controls, and drop
        to a row of their own below the title when the screen is narrow.
      */}
      {actions ? (
        <div className="order-last flex w-full min-w-0 flex-wrap items-center justify-end gap-2 [&>div]:max-w-full [&>div]:flex-wrap sm:order-none sm:w-auto">
          {actions}
        </div>
      ) : null}

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onSearch}
          className="hidden h-11 w-72 items-center gap-2 rounded-full bg-card pr-1.5 pl-5 text-sm text-muted-foreground shadow-card outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 xl:flex"
        >
          Search anything …
          <KbdGroup className="ml-auto">
            <Kbd>Ctrl</Kbd>
            <Kbd>K</Kbd>
          </KbdGroup>
          <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground">
            <SearchIcon className="size-4" />
          </span>
        </button>
        <Button variant="outline" size="icon-lg" onClick={onSearch} aria-label="Search" className="xl:hidden">
          <SearchIcon />
        </Button>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button asChild variant="outline" size="icon-lg" className="relative" aria-label={bellLabel}>
              <Link to="/inbox">
                <BellIcon />
                {unread > 0 && <CountBubble value={unread} tone="alert" />}
              </Link>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">{bellLabel}</TooltipContent>
        </Tooltip>
      </div>
    </header>
  );
}
