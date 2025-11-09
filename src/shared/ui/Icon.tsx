import React from 'react';

interface IconProps {
  // Мы будем передавать компонент иконки через пропс `Svg`
  Svg: React.FC<React.SVGProps<SVGSVGElement>>;
  size?: number; // Размер иконки
  className?: string;
}

export const Icon: React.FC<IconProps> = ({ Svg, size = 24, className }) => {
  return (
    <Svg
      className={`icon ${className || ''}`}
      width={size}
      height={size}
    />
  );
};