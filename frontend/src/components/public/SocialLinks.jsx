import { InstagramIcon, YoutubeIcon, FacebookIcon } from '../icons/SocialIcons';

const ITEMS = [
  { key: 'instagram', label: 'Instagram', Icon: InstagramIcon },
  { key: 'youtube', label: 'YouTube', Icon: YoutubeIcon },
  { key: 'facebook', label: 'Facebook', Icon: FacebookIcon },
];

/** Renders only social profiles that are configured in site settings. */
export function SocialLinks({ social }) {
  const items = ITEMS.filter((i) => social?.[i.key]);
  if (!items.length) return null;
  return (
    <div className="social-row">
      {items.map(({ key, label, Icon }) => (
        <a key={key} href={social[key]} target="_blank" rel="noopener noreferrer" className="social-btn" aria-label={`3S Sports on ${label} (opens in a new tab)`}>
          <Icon />
        </a>
      ))}
    </div>
  );
}
