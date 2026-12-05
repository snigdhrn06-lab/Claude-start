import { ICONS, IconName } from './iconPaths';

export function Icon({ name, size = 20, className = '', stroke = 2, title }: { name: IconName; size?: number; className?: string; stroke?: number; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden={title ? undefined : true} role={title ? 'img' : undefined}>
      {title ? <title>{title}</title> : null}
      <path d={ICONS[name]} />
    </svg>
  );
}
