import { Link } from 'react-router-dom';
import { Icon, type IconName } from '../../components/Icon';
import { PageHead, Panel } from '../../components/Page';

/** Simple message page (404 and similar). */
export function ComingSoon({ eyebrow, title, line, icon }: { eyebrow: string; title: string; line: string; icon: IconName }) {
  return (
    <div style={{ maxWidth: 880 }}>
      <PageHead eyebrow={eyebrow} title={title} />
      <Panel style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
        <span style={{ color: 'var(--xp)' }}><Icon name={icon} size={56} strokeWidth={1.25} /></span>
        <div style={{ display: 'grid', gap: 8 }}>
          <p style={{ fontSize: 18 }}>{line}</p>
          <p className="muted" style={{ fontSize: 14 }}><Link to="/play">Back to Play</Link></p>
        </div>
      </Panel>
    </div>
  );
}
