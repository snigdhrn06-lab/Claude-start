import { motion } from 'framer-motion';
import { EASE_OUT, usePrefersReducedMotion } from '../motion';

export function Stamp({ children, red = false, delay = 0 }: { children: React.ReactNode; red?: boolean; delay?: number }) {
  const reduced = usePrefersReducedMotion();
  return (
    <motion.span
      className={`stamp ${red ? 'red' : ''}`}
      initial={reduced ? false : { scale: 1.6, opacity: 0, rotate: -12 }}
      animate={{ scale: 1, opacity: 1, rotate: -4 }}
      transition={{ duration: 0.32, ease: EASE_OUT, delay }}
    >
      {children}
    </motion.span>
  );
}
