import React from 'react';

// props, которые может принимать кнопка
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode; // Текст или иконка внутри кнопки
  className?: string; 
}


export const Button: React.FC<ButtonProps> = ({ children, className, ...props }) => {
  return (
    <button className={`button ${className || ''}`} {...props}>
      {children}
    </button>
  );
};