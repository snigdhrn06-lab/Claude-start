import { initials } from '../format';

export function Monogram({ name, size = 36, struck = false, className = '' }: { name: string; size?: number; struck?: boolean; className?: string }) {
  return (
    <span className={`monogram ${struck ? 'struck' : ''} ${className}`} style={{ width: size, height: size, fontSize: size * 0.4 }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
