import type { ComponentType } from "react";

/** Props every icon in the app accepts: lucide-react glyphs and the ones drawn in this folder. */
export interface IconBaseProps {
  className?: string;
  size?: number;
}

/** An icon component, as nav tables and state looks pass them around. */
export type IconComponent = ComponentType<IconBaseProps>;
