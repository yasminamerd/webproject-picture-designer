import { useState, useEffect } from 'react';
import { Button } from '../shared/ui/button/Button';

export const ThemeSwitcher = () => {
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  useEffect(() => {
    document.body.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === 'light' ? 'dark' : 'light'));
  };

  // Кнопка встраивается в навбар (см. Navbar), без fixed — иначе перекрывала «Войти» справа.
  return (
    <Button type="button" onClick={toggleTheme}>
      Сменить тему
    </Button>
  );
};
