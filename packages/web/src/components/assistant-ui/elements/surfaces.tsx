"use client";

import type { ComponentProps, ReactNode } from "react";
import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * How long the thread keeps its scroll position after a panel opens or closes,
 * in ms, so the jump in height does not pull the viewport along.
 */
export const DISCLOSURE_SCROLL_LOCK_MS = 200;

export const paper = "bg-background border border-border/60 dark:bg-popover";

export const field = "bg-foreground/[0.04] dark:bg-foreground/[0.06]";

export const inkButton =
  "bg-foreground text-background hover:opacity-90";

export const collapsePanel =
  "overflow-hidden";

export const mono = "font-mono text-[11px] tracking-tight";

/** Hairline between the rows of a tool-call panel. */
export function PanelDivider() {
  return <div className="bg-foreground/[0.06] mx-3.5 h-px" />;
}

const labelSwap =
  "col-start-1 row-start-1 flex w-max items-center gap-1.5 leading-none";

const labelSwapIn = "opacity-100";

const labelSwapOut = "pointer-events-none select-none opacity-0";

export function ShimmerLabel({
  active = true,
  className,
  ...props
}: ComponentProps<"span"> & { active?: boolean }) {
  return (
    <span
      className={cn(active && "shimmer motion-reduce:animate-none", className)}
      {...props}
    />
  );
}

export function SwapLabel({
  active,
  children,
  className,
}: {
  active: 0 | 1;
  children: [ReactNode, ReactNode];
  className?: string;
}) {
  const layers = [useRef<HTMLSpanElement>(null), useRef<HTMLSpanElement>(null)];
  const [width, setWidth] = useState<number | null>(null);

  useLayoutEffect(() => {
    const target = layers[active]?.current;
    if (!target) return undefined;
    const measure = () =>
      setWidth(Math.ceil(target.getBoundingClientRect().width));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(target);
    return () => observer.disconnect();
  }, [active]);

  return (
    <span
      style={width === null ? undefined : { width }}
      className={cn(
        "grid overflow-x-clip",
        className,
      )}
    >
      {children.map((layer, index) => (
        <span
          key={index}
          ref={layers[index]}
          aria-hidden={active !== index}
          className={cn(
            labelSwap,
            active === index ? labelSwapIn : labelSwapOut,
          )}
        >
          {layer}
        </span>
      ))}
    </span>
  );
}
