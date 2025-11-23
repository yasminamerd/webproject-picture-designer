import { useState, useEffect } from 'react';
import { Button } from '../shared/ui/button/Button'; 

export const ThemeSwitcher = () => {
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  useEffect(() => {
    document.body.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(currentTheme => (currentTheme === 'light' ? 'dark' : 'light'));
  };

  return (
    <Button 
      onClick={toggleTheme} 
      style={{ 
        position: 'fixed', 
        top: '1.5rem', 
        right: '1.5rem', 
        zIndex: 1000
      }}
    >
      Сменить тему
    </Button>
  );
};