import type { Meta, StoryObj } from '@storybook/react';
import { Icon } from './Icon';
import { AddIcon } from '../assets/icons/AddIcon'; // Наша иконка, которую мы создали

const meta: Meta<typeof Icon> = {
  title: 'Shared/Icon',
  component: Icon,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Icon>;

export const Default: Story = {
  args: {
    Svg: AddIcon,
  },
};

export const Large: Story = {
  args: {
    Svg: AddIcon,
    size: 48,
  },
};

export const CustomColor: Story = {
  args: {
    Svg: AddIcon,
    className: 'icon-blue', // Зададим цвет через CSS класс
  },
};