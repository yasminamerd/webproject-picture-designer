import React, { forwardRef } from 'react';

// Принимаем все стандартные пропсы для input + label
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  className?: string;
}

// Используем forwardRef, чтобы можно было передать ref на input извне, это хорошая практика
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, className, type, ...props }, ref) => {
    // Особая логика для input type="file"
    if (type === 'file') {
      return (
        <label className={`input-file-label ${className || ''}`}>
          {label || 'Выбрать файл'}
          <input
            type="file"
            ref={ref}
            className="input-file-hidden"
            {...props}
          />
        </label>
      );
    }

    // Обычный input для текста, пароля и т.д.
    return (
      <input
        type={type}
        ref={ref}
        className={`input ${className || ''}`}
        {...props}
      />
    );
  }
);