import { Link } from 'react-router-dom';

const navStyles: React.CSSProperties = {
  backgroundColor: 'var(--nav-bg-color)',
  padding: '1rem',
  display: 'flex',
  gap: '1rem',
};

const linkStyles: React.CSSProperties = {
  color: 'var(--nav-text-color)',
  textDecoration: 'none',
  fontSize: '1.1rem',
};

export const Navbar = () => {
  return (
    <nav style={navStyles}>
      <Link to="/" style={linkStyles}>
        Редактор
      </Link>
      <Link to="/about" style={linkStyles}>
        О проекте
      </Link>
    </nav>
  );
};
