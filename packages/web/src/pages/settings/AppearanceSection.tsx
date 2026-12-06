import { useTheme } from 'next-themes';

import { MonitorCogIcon, MoonIcon, SunIcon } from '@/components/icons';
import { FieldDescription, FieldLegend, FieldSet } from '@/components/ui/field';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

const LOCAL_HINT = 'Applies immediately and is saved in this browser only.';

const THEMES = [
  { value: 'light', label: 'Light', icon: SunIcon },
  { value: 'dark', label: 'Dark', icon: MoonIcon },
  { value: 'system', label: 'System', icon: MonitorCogIcon },
] as const;

/**
 * Appearance preferences never reach the server.
 *
 * They sit in their own section instead of hanging below the tabs, because
 * the two storage models are genuinely different: everything else on this
 * page needs "Save" and then applies everywhere, these apply at once and
 * only here. The same choice sits in the assistant menu at the foot of the
 * rail; all three options are visible, so nobody has to cycle to find one.
 */
export function AppearanceSection() {
  const { theme, setTheme } = useTheme();

  return (
    <div>
      <FieldSet>
        <FieldLegend variant="label">Theme</FieldLegend>
        <FieldDescription>{LOCAL_HINT}</FieldDescription>
        <ToggleGroup
          type="single"
          variant="outline"
          value={theme ?? 'system'}
          onValueChange={(value) => {
            if (value) setTheme(value);
          }}
          aria-label="Theme"
        >
          {THEMES.map(({ value, label, icon: Icon }) => (
            <ToggleGroupItem key={value} value={value}>
              <Icon data-icon="inline-start" />
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </FieldSet>
    </div>
  );
}
