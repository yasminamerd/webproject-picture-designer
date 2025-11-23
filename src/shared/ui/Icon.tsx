import React from 'react';

interface IconProps {
  // 
  Svg: React.FC<React.SVGProps<SVGSVGElement>>;
  size?: number; 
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