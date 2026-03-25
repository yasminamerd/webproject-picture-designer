// Верхняя панель: навигация + вход через Keycloak (демонстрация auth для зачёта).
import { Link } from 'react-router-dom';
import { ThemeSwitcher } from '../features/ThemeSwitcher';
import { useAuth } from '../shared/auth/AuthContext';

// Стили через объект — без отдельного CSS-модуля, чтобы не усложнять учебный проект.
const navStyles: React.CSSProperties = {
  position: 'relative',
  zIndex: 1000,
  backgroundColor: 'var(--nav-bg-color)',
  padding: '1rem',
  display: 'flex',
  gap: '1rem',
  alignItems: 'center',
  flexWrap: 'wrap',
};

const linkStyles: React.CSSProperties = {
  color: 'var(--nav-text-color)',
  textDecoration: 'none',
  fontSize: '1.1rem',
};

export const Navbar = () => {
  const auth = useAuth();

  return (
    <nav style={navStyles}>
      <ThemeSwitcher />
      <Link to="/" style={linkStyles}>
        Редактор
      </Link>
      <Link to="/about" style={linkStyles}>
        О проекте
      </Link>

      <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
        {!auth.ready && <span style={{ opacity: 0.8 }}>Auth: загрузка…</span>}
        {auth.ready && !auth.authenticated && <button onClick={auth.login}>Войти</button>}
        {auth.ready && auth.authenticated && (
          <>
            <span style={{ opacity: 0.9 }}>Пользователь: {auth.username ?? 'ok'}</span>
            <button onClick={auth.logout}>Выйти</button>
          </>
        )}
      </div>
    </nav>
  );
};
