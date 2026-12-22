import { Facebook, Instagram, Music2, Twitter, Youtube } from 'lucide-react';
import { useSite } from '../lib/content';

/** Only confirmed accounts appear. An empty link in the admin panel hides its icon. */
export function SocialLinks({ size }: { size: number }) {
  const { contact } = useSite().content.settings;
  const links = ([['Facebook', contact.facebook, Facebook], ['X', contact.x, Twitter], ['Instagram', contact.instagram, Instagram], ['YouTube', contact.youtube, Youtube], ['TikTok', contact.tiktok, Music2]] as const).filter(([, url]) => url);
  return <div className="social-icons">{links.map(([name, url, Icon]) => <a key={name} href={url} aria-label={name} target="_blank" rel="noreferrer"><Icon size={size} /></a>)}</div>;
}
