import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { play } from '../lib/sound';
import s from './Button.module.css';

type Variant = 'primary' | 'secondary' | 'text' | 'danger';
interface Props extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: Variant; icon?: IconName; iconRight?: IconName; size?: 'md' | 'lg' | 'sm'; children?: ReactNode }

export const Button = forwardRef<HTMLButtonElement, Props>(function Button({ variant = 'secondary', icon, iconRight, size = 'md', className = '', children, onClick, ...rest }, ref) {
  return (
    <button ref={ref} className={`${s.btn} ${s[variant]} ${s[size]} ${className}`} onClick={(e) => { play('tap'); onClick?.(e); }} {...rest}>
      {icon && <Icon name={icon} size={size === 'sm' ? 16 : 20} />}
      {children && <span>{children}</span>}
      {iconRight && <Icon name={iconRight} size={size === 'sm' ? 16 : 20} />}
    </button>
  );
});
