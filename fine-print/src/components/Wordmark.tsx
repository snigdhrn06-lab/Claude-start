import s from './Wordmark.module.css';

/** "fine print", lowercase, with the dot of the i as a marigold coin. */
export function Wordmark({ size = 24 }: { size?: number }) {
  return (
    <span className={s.mark} style={{ fontSize: size }} aria-label="The Fine Print" role="img">
      <span aria-hidden="true">f<span className={s.i}>ı<span className={s.coin} /></span>ne pr<span className={s.i}>ı<span className={s.coin} /></span>nt</span>
    </span>
  );
}
