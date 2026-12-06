import {
  AudioLinesIcon as AudioLines,
  ClipboardCheckIcon as ClipboardList,
  ClockIcon as Clock,
  BellIcon as Bell,
  LayoutGridIcon as LayoutDashboard,
  MessageSquareIcon as MessageSquare,
  RadioTowerIcon as RadioTower,
  SendIcon as Send,
  SlidersHorizontalIcon as SlidersHorizontal,
  WrenchIcon as Wrench,
} from "@/components/icons";

/** The route icons, by route, so the rail, the palette and the pages agree. */
export const OverviewIcon = LayoutDashboard;
export const ConversationsIcon = MessageSquare;
export const VoiceIcon = AudioLines;
export const TasksIcon = ClipboardList;
export const AssignmentsIcon = Send;
export const SchedulesIcon = Clock;
export const GatewaysIcon = RadioTower;
/** The notifications route keeps its `/inbox` path and `InboxIcon` name. */
export const InboxIcon = Bell;
// A wrench, not sparkles: skills are crafted, not conjured - and the plug
// took the MCP job on the tools route.
export const SkillsIcon = Wrench;
export const SettingsIcon = SlidersHorizontal;
