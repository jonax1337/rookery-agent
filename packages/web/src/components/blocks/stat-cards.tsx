import type { ReactNode } from 'react';
import { NavLink } from 'react-router';

import type { IconComponent } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/**
 * The headline number row from `dashboard-01/components/section-cards.tsx`.
 *
 * Compact stock cards keep the headline row above the page's actual work.
 * Column counts follow the page container, including narrow detail pages.
 *
 * What is NOT here is the trend badge. The original's "+12.5% vs. last
 * month" needs a previous-period value, and the server has none: nothing
 * in the API returns a comparison window (see serverGaps). A percentage
 * invented on the client would be the most convincing lie on the page, so
 * `CardAction` takes only badges the calling page can actually prove - "3
 * running", "capped", "+4 in 7 days" - and a card whose number rests on a
 * capped list says so in its footnote.
 */

export interface StatCardProps {
  /** The small line above the number. Plain text: it doubles as the link label. */
  label: string;
  /** A glyph for what is counted, shown in a round chip before the label. */
  icon?: IconComponent;
  /** The number itself, already formatted (`formatNumber` from `@/lib/stats`). */
  value: ReactNode;
  /** Provable badge only - a count, a state, "capped". Never a trend. */
  badge?: ReactNode;
  /** First footer line: the sentence the number tells. */
  headline?: ReactNode;
  /** Second footer line: where the number comes from, when that is not obvious. */
  footnote?: ReactNode;
  /** Turns the whole card into a link to the page that owns the number. */
  to?: string;
  className?: string;
}

export function StatCard({ label, icon: Icon, value, badge, headline, footnote, to, className }: StatCardProps) {
  const hasFooter = headline !== undefined || footnote !== undefined;

  return (
    <Card size="sm" className={cn('@container/card min-w-0', to && 'relative', className)}>
      <CardHeader className="flex flex-col gap-1">
        <div className="flex min-w-0 items-center gap-3">
          {Icon ? (
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-foreground">
              <Icon className="size-[1.125rem]" />
            </span>
          ) : null}
          <CardDescription className="truncate text-[0.9375rem] font-semibold text-foreground">{label}</CardDescription>
        </div>
        <CardTitle className="mt-3 max-w-full break-words text-[2rem] leading-none font-semibold tracking-tight tabular-nums group-data-[size=sm]/card:text-[2rem]">
          {value}
        </CardTitle>
        {badge ? (
          <CardAction className="mt-1 max-w-full self-start **:data-[slot=badge]:max-w-full **:data-[slot=badge]:whitespace-normal">
            {badge}
          </CardAction>
        ) : null}
      </CardHeader>
      {hasFooter ? (
        <CardFooter className="mt-auto flex-col items-start gap-1 text-xs leading-relaxed">
          {headline !== undefined ? (
            <div className="max-w-full break-words font-medium">{headline}</div>
          ) : null}
          {footnote !== undefined ? <div className="text-muted-foreground">{footnote}</div> : null}
        </CardFooter>
      ) : null}
      {/*
        The link is an overlay rather than a wrapper, so the card keeps its
        own surface and the whole card stays one target.
      */}
      {to ? (
        <NavLink
          to={to}
          aria-label={label}
          className="absolute inset-0 z-10 rounded-3xl outline-none hover:bg-foreground/[0.025] focus-visible:ring-3 focus-visible:ring-ring/40"
        />
      ) : null}
    </Card>
  );
}

export interface StatCardsProps {
  /** The cards, in reading order. */
  items?: readonly StatCardProps[];
  /** Alternative to `items` when a card needs markup a prop cannot carry. */
  children?: ReactNode;
  className?: string;
}

export function StatCards({ items, children, className }: StatCardsProps) {
  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-4 px-4 lg:px-6 @xl/main:grid-cols-2 @4xl/main:grid-cols-4',
        className,
      )}
    >
      {items?.map((item) => <StatCard key={item.label} {...item} />)}
      {children}
    </div>
  );
}

/**
 * The badge a number wears when it is not the whole truth.
 *
 * This is the one place the app admits that a count rests on a list that hit
 * the server limit.
 *
 * Returns a spreadable object, which covers both call shapes:
 * `<StatCard … {...cappedBadge(loaded >= LIMIT)} />`.
 */
export function cappedBadge(capped: boolean): Pick<StatCardProps, 'badge'> {
  if (!capped) return {};
  return { badge: <Badge variant="outline">capped</Badge> };
}

/**
 * The stat row while it is still loading, in the geometry it will have.
 *
 * Three detail pages drew this by hand next to the real row. A skeleton that
 * lives anywhere but next to the component it imitates drifts away from it the
 * first time the card changes.
 */
export function StatCardsSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <StatCards>
      {Array.from({ length: cards }, (_, index) => (
        <Card key={index} size="sm" className="@container/card">
          <CardHeader>
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-2 h-8 w-20" />
          </CardHeader>
          <CardFooter>
            <Skeleton className="h-4 w-32" />
          </CardFooter>
        </Card>
      ))}
    </StatCards>
  );
}
