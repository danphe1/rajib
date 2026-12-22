import { formatDay, useSite } from '../lib/content';

export function Verified({ item }: { item: { verifiedOn: string } }) {
  const { t } = useSite();
  if (!item.verifiedOn) return null;
  return <small className="verified-on">{t(`स्रोत जाँचिएको: ${formatDay(item.verifiedOn, 'ne')}`, `Source checked ${formatDay(item.verifiedOn, 'en')}`)}</small>;
}
