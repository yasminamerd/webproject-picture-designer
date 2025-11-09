import React from 'react';

// props, которые может принимать кнопка
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode; // Текст или иконка внутри кнопки
  className?: string; // Необязательный класс для стилизации
}

// Создаем компонент. Он принимает все стандартные атрибуты кнопки + наши.
export const Button: React.FC<ButtonProps> = ({ children, className, ...props }) => {
  return (
    <button className={`button ${className || ''}`} {...props}>
      {children}
    </button>
  );
};