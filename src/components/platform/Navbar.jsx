import { NavLink, Link, useLocation } from 'react-router-dom';
import { appText } from '../../appText';
import { useCurrentGame } from '../../useCurrentGame';
import styles from './Navbar.module.css';

const icons = {
  games: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
  playing: <><circle cx="12" cy="12" r="9" /><path d="M10 8.5l5.5 3.5-5.5 3.5z" /></>,
  stats: <path d="M5 20v-8M12 20V5M19 20v-11" />,
};

/**
 * The bar at the top (logo, settings) and the three sections. On a wide screen the sections sit in the top bar,
 * on a phone they become a tab bar at the bottom, like a native app.
 */
export default function Navbar({ lang, onOpenSettings }) {
  const t = appText[lang];
  const current = useCurrentGame();
  const tabs = [
    { to: '/', id: 'games', end: true },
    { to: '/playing', id: 'playing' },
    { to: '/stats', id: 'stats' },
  ];
  // the catalog and every game page belong to "Games"
  const { pathname } = useLocation();
  const inGames = pathname === '/' || pathname.startsWith('/games');
  return (
      <header className={styles.bar}>
        <Link to="/" className={styles.logo}>In<span className={styles.logoTra}>Tra</span>Games</Link>
        <nav aria-label={t.sections} className={styles.tabs}>
          {tabs.map(({ to, id, end }) => (
            <NavLink key={id} to={to} end={end} className={({ isActive }) => `${styles.tab} ${isActive || (id === 'games' && inGames) ? styles.active : ''}`}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">{icons[id]}</svg>
              <span>{t.tabs[id]}</span>
              {id === 'playing' && current && <span className={styles.dot} role="img" aria-label={t.hasGame} />}
            </NavLink>
          ))}
        </nav>
        <button className={styles.settings} onClick={onOpenSettings} aria-label={t.settings.open}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 7h16M4 17h16" /><circle cx="9" cy="7" r="2.4" fill="var(--surface)" /><circle cx="15" cy="17" r="2.4" fill="var(--surface)" /></svg>
          <span>{lang.toUpperCase()}</span>
        </button>
      </header>
  );
}
