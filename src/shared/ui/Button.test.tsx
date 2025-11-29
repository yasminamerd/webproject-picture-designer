import { render } from '@testing-library/react';
import '@testing-library/jest-dom'; // Импортируем, чтобы работало toBeInTheDocument
import { Button } from './Button';

test('Button renders with text', () => {
  // Достаем функцию getByText прямо из результата рендера (так надежнее)
  const { getByText } = render(<Button>Привет, Тест</Button>);

  // Ищем элемент
  const buttonElement = getByText(/Привет, Тест/i);

  // Проверяем
  expect(buttonElement).toBeInTheDocument();
});
