import { cn } from '@/lib/utils';

interface AssistantAvatarProps {
  busy?: boolean;
  label: string;
  className?: string;
}

/** The rook app icon doubles as the assistant's face; motion carries live state. */
export function AssistantAvatar({ busy = false, label, className }: AssistantAvatarProps) {
  return (
    <span
      role="img"
      aria-label={busy ? label + ', thinking' : label}
      className={cn('relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-lg', className)}
    >
      <img
        src="/app-icon.svg"
        alt=""
        width={32}
        height={32}
        className={cn('size-full', busy && 'motion-safe:animate-pulse')}
      />
    </span>
  );
}
