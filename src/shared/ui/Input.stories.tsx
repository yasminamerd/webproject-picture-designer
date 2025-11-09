import type { Meta, StoryObj } from '@storybook/react';
import { Input } from './Input';

const meta: Meta<typeof Input> = {
  title: 'Shared/Input',
  component: Input,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Input>;

export const TextInput: Story = {
  args: {
    placeholder: 'Введите текст...',
  },
};

export const FileInput: Story = {
  args: {
    type: 'file',
    label: 'Загрузить изображение',
  },
};

export const DisabledInput: Story = {
  args: {
    placeholder: 'Недоступно',
    disabled: true,
  },
};