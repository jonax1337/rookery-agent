import { useCallback, useEffect, useState } from 'react';
import { NavLink } from 'react-router';
import { useTheme } from 'next-themes';
import { api } from '@/lib/api';
import { PROVIDER_LABEL } from '@/lib/format';
import { formatDateTime, formatNumber } from '@/lib/stats';
import type { ProviderQuota, ProviderStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useChatSession, useConfig, useConnection } from '@/providers/rookery-provider';
import { ProviderIcon } from '@/components/provider-icon';
import { AssistantAvatar } from '@/components/shell/assistant-avatar';
import { CONNECTION_LABEL, connectionStatus, type ConnectionStatus } from '@/components/shell/connection-status';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Progress } from '@/components/ui/progress';
import {
  RefreshCwIcon,
  SlidersHorizontalIcon,
} from "@/components/icons";

const STATUS_DETAIL: Record<ConnectionStatus, string> = {
  online: 'Connected to the Rookery server',
  offline: 'The Rookery server is not responding',
  connecting: 'Connecting to the server',
};

/**
 * The rail's foot: who the app is and whether it is reachable.
 *
 * A round avatar - the rook app icon, the only account Rookery has - with a dot
 * for the connection: green online, amber connecting, red offline. The
 * assistant's icon pulses while a turn is running.
 *
 * The old sidebar showed a green dot and one sentence and nothing else; the
 * menu behind it now holds what used to be scattered - provider quotas, the
 * appearance switch that sat in the header, and the way back online.
 */
export function NavStatus({ side = 'right' }: { side?: 'right' | 'top' }) {
  const { assistantName, config, providers } = useConfig();
  const { connected, offline, socket, reload } = useConnection();
  const { chat } = useChatSession();
  const { theme, setTheme } = useTheme();

  const status = connectionStatus(connected, offline);
  // The menu names the machine rather than describing the state again - the
  // line above it already says "Connected". `0.0.0.0` means "every interface",
  // which is not an address anyone can type, so the page's own hostname stands
  // in for it; the port is always the server's own.
  const host = config?.host && config.host !== '0.0.0.0' ? config.host : window.location.hostname;
  const statusDetail = config?.port === undefined ? STATUS_DETAIL[status] : `${host}:${config.port}`;

  const reconnect = useCallback(() => {
    // The socket reconnects on a backoff timer by itself; `connect()` is the
    // "now, please" version of it, and the REST state has to come along.
    socket.connect();
    void reload();
  }, [reload, socket]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={assistantName + ', ' + CONNECTION_LABEL[status]}
        className="relative grid size-11 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/40 data-[state=open]:ring-3 data-[state=open]:ring-ring/30"
      >
        <AssistantAvatar busy={chat.busy} label={assistantName} className="size-11 rounded-full" />
        <StatusDot status={status} className="absolute right-0 bottom-0 size-3 ring-2 ring-background" />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        className="w-64"
        side={side}
        align="end"
        sideOffset={8}
      >
        <DropdownMenuLabel className="p-0 font-normal">
          <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
            <AssistantAvatar busy={chat.busy} label={assistantName} />
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{assistantName}</span>
              <span className="truncate text-xs text-muted-foreground">{statusDetail}</span>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {providers.length > 0 && (
          <>
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-xs text-muted-foreground">
                Providers
              </DropdownMenuLabel>
              {providers.map((provider) => (
                <ProviderQuotaSub key={provider.id} provider={provider} />
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </>
        )}

        <DropdownMenuLabel className="text-xs text-muted-foreground">
          Appearance
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme ?? 'system'} onValueChange={setTheme}>
          <DropdownMenuRadioItem value="light">Light</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">Dark</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">System</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />

        <DropdownMenuItem asChild>
          <NavLink to="/settings">
            <SlidersHorizontalIcon />
            Settings
          </NavLink>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={reconnect}>
          <RefreshCwIcon />
          Reconnect
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const STATUS_DOT: Record<ConnectionStatus, string> = {
  online: 'bg-status-ok',
  offline: 'bg-status-error',
  connecting: 'bg-status-warn',
};

function StatusDot({ status, className }: { status: ConnectionStatus; className?: string }) {
  return <span aria-hidden="true" className={cn('rounded-full', STATUS_DOT[status], className)} />;
}

/**
 * One provider's quota windows, fetched the first time its submenu opens.
 *
 * `GET /api/providers/:id/usage` shells out to the provider's CLI, so it is
 * far too expensive to load for a sidebar nobody has opened. Everything shown
 * is what that call returns - no window, no bar.
 */
function ProviderQuotaSub({ provider }: { provider: ProviderStatus }) {
  const [open, setOpen] = useState(false);
  const [quota, setQuota] = useState<ProviderQuota | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const failure = error ?? quota?.error;

  useEffect(() => {
    // `error` is in the guard on purpose: the effect re-runs when `loading`
    // flips back, and a failed fetch would otherwise be retried in a loop.
    if (!open || quota || error || loading) return;
    setLoading(true);
    api
      .providerUsage(provider.id)
      .then(setQuota)
      .catch(() => setError('Usage unavailable'))
      .finally(() => setLoading(false));
  }, [error, loading, open, provider.id, quota]);

  return (
    <DropdownMenuSub open={open} onOpenChange={setOpen}>
      <DropdownMenuSubTrigger>
        <ProviderIcon provider={provider.id} label={provider.displayName} className="size-4" />
        {/* The name never gives way; a long version string ("2.1.263 (Claude
            Code)") is the part that may be cut. */}
        <span className="shrink-0">{PROVIDER_LABEL[provider.id] ?? provider.displayName}</span>
        {provider.version && (
          <span className="numeric ml-auto min-w-0 truncate text-xs text-muted-foreground">
            {provider.version}
          </span>
        )}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="w-64 p-3">
        {loading && <p className="text-xs text-muted-foreground">Loading …</p>}
        {!loading && failure && <p className="mb-2 text-xs text-destructive">{failure}</p>}
        {!loading && !error && quota && !quota.error && quota.windows.length === 0 && (
          <p className="text-xs text-muted-foreground">No usage reported.</p>
        )}
        {!loading &&
          !error &&
          quota?.windows.map((window) => (
            <div key={window.kind} className="mb-3 space-y-1 last:mb-0">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="truncate">{window.label}</span>
                <span className="numeric text-muted-foreground">
                  {/* Counts up when the submenu opens; at rest this is
                      `formatPercent`'s "42%" again - en-GB percent puts no
                      space before the sign. */}
                  {formatNumber(window.percent)}%
                </span>
              </div>
              <Progress value={window.percent} />
              {window.resetsAt && (
                <p className="text-2xs text-muted-foreground">
                  Resets {formatDateTime(window.resetsAt)}
                </p>
              )}
            </div>
          ))}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}
