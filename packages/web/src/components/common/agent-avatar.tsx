import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { portraitUrl } from '@/lib/agent-portrait';

interface AgentAvatarProps {
  agent: { id: string; name: string };
  size?: 'sm' | 'default' | 'lg';
  className?: string;
}

/** An agent's rook portrait. Decorative: the name always stands beside it. */
export function AgentAvatar({ agent, size = 'sm', className }: AgentAvatarProps) {
  return (
    <Avatar size={size} className={className}>
      <AvatarImage src={portraitUrl(agent.id)} alt="" draggable={false} />
      <AvatarFallback>{agent.name.slice(0, 1).toUpperCase()}</AvatarFallback>
    </Avatar>
  );
}
