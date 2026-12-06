import type { ProviderStatus, PublicConfig } from '@/lib/types';
import { DefaultProviderSection } from './DefaultProviderSection';
import { ProviderFallbackSection } from './ProviderFallbackSection';
import { ProviderProfilesSection } from './ProviderProfilesSection';

export function ProvidersSection({
  draft,
  providers,
  set,
}: {
  draft: PublicConfig;
  providers: readonly ProviderStatus[];
  set(patch: Partial<PublicConfig>): void;
}) {
  return (
    <>
      <DefaultProviderSection draft={draft} providers={providers} set={set} />
      <div>
        <ProviderFallbackSection draft={draft} providers={providers} set={set} />
      </div>
      <div>
        <ProviderProfilesSection providers={providers} />
      </div>
    </>
  );
}
