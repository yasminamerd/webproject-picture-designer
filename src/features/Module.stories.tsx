import type { Meta, StoryObj } from '@storybook/react';
import { fn } from '@storybook/test';
import Module from './Module';
import React from 'react';

const meta = {
  title: 'Features/Module',
  component: Module,
  parameters: {
    layout: 'fullscreen',
  },
  // Декоратор, чтобы создать "контейнер", как в реальном приложении
  decorators: [
    (Story) => (
      <div
        style={{
          position: 'relative',
          width: '100vw',
          height: '100vh',
          backgroundColor: '#eee',
          overflow: 'hidden',
        }}
      >
        <Story />
      </div>
    ),
  ],
  tags: ['autodocs'],
} satisfies Meta<typeof Module>;

export default meta;
type Story = StoryObj<typeof meta>;

//  (тестовые) данные
const mockData = {
  id: 1,
  x: 100,
  y: 100,
  width: 200,
  height: 200,
  zIndex: 1,
};

const sampleImage = 'https://via.placeholder.com/800x600.png?text=Background+Image';

/**
 * Базовое состояние модуля без фонового изображения.
 * Используется для проверки перетаскивания и изменения размеров.
 */
export const Simple: Story = {
  args: {
    data: mockData,
    mainImage: null,
    onUpdate: fn(),
    onDelete: fn(),
    onBringToFront: fn(),
  },
};

/**
 * Модуль поверх изображения.
 * Демонстрирует эффект "прозрачного окна" (clipping mask effect).
 */
export const WithImageEffect: Story = {
  args: {
    data: { ...mockData, x: 200, y: 200 },
    mainImage: sampleImage,
    onUpdate: fn(),
    onDelete: fn(),
    onBringToFront: fn(),
  },
  // декоратор с картинкой на фоне, чтобы эффект "окна" сработал визуально
  decorators: [
    (Story) => (
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundImage: `url(${sampleImage})`,
          backgroundSize: 'contain',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        {}
        <div
          style={{
            position: 'relative',
            width: '800px',
            height: '600px',
            border: '1px dashed red',
          }}
        >
          <Story />
        </div>
      </div>
    ),
  ],
};
