import React, { useEffect, useRef, useState } from 'react';
import interact from 'interactjs';
import type { InteractEvent } from '@interactjs/types';

// --- ТИПЫ И ИНТЕРФЕЙСЫ ---

// Описываем "чертеж" данных для одного модуля.
// Любой объект, который мы называем ModuleData, обязан иметь эти поля с указанными типами.
export interface ModuleData {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
}

// Описываем все props (свойства), которые этот компонент получает от родителя (EditorPage).
interface ModuleProps {
  data: ModuleData; // Данные этого конкретного модуля.
  mainImage: string | null; // URL фоновой картинки или null, если ее нет.
  onUpdate: (id: number, newProps: Partial<ModuleData>) => void; // Функция для обновления данных модуля.
  onDelete: (id: number) => void; // Функция для удаления модуля.
  onBringToFront: (id: number) => void; // Функция для перемещения модуля на передний план.
}

// --- КОМПОНЕНТ ---

function Module({ data, mainImage, onUpdate, onDelete, onBringToFront }: ModuleProps) {
  // Создаем ref - прямую ссылку на DOM-элемент нашего главного div.
  // Это нужно, чтобы библиотека interact.js могла с ним работать напрямую.
  const moduleRef = useRef<HTMLDivElement>(null);

  // Создаем состояние для хранения стилей внутреннего изображения (эффект "окна").
  const [innerImgStyle, setInnerImgStyle] = useState<React.CSSProperties>({});

  // --- ЛОГИКА (ЭФФЕКТЫ) ---

  // Этот useEffect отвечает за всю интерактивность: перетаскивание и изменение размера.
  // Он запускается один раз при создании модуля и перезапускается, если его данные (размер, позиция) изменятся.
  useEffect(() => {
    const element = moduleRef.current;
    if (!element) return; // Если DOM-элемент еще не создан, ничего не делаем.

    // Принудительно устанавливаем стили из props. Это синхронизирует DOM с состоянием React.
    element.style.transform = `translate(${data.x}px, ${data.y}px)`;
    element.style.width = `${data.width}px`;
    element.style.height = `${data.height}px`;

    // Сохраняем текущую позицию для расчетов во время перетаскивания.
    const position = { x: data.x, y: data.y };

    // Инициализируем библиотеку interact.js на нашем элементе.
    interact(element)
      .draggable({
        // ВАЖНО: Говорим interact.js игнорировать клики по кнопке удаления.
        // Без этого клик по 'X' будет начинать перетаскивание, а не удаление.
        ignoreFrom: '.delete-btn',
        listeners: {
          // 'move' вызывается при каждом движении мыши во время перетаскивания.
          move(event: InteractEvent) {
            position.x += event.dx;
            position.y += event.dy;
            (event.target as HTMLElement).style.transform =
              `translate(${position.x}px, ${position.y}px)`;
          },
          // 'end' вызывается, когда пользователь отпускает кнопку мыши.
          end() {
            // Сообщаем родителю (EditorPage) новую позицию, чтобы он обновил состояние.
            onUpdate(data.id, { x: position.x, y: position.y });
          },
        },
      })
      .resizable({
        ignoreFrom: '.delete-btn', // То же самое для изменения размера.
        edges: { top: true, left: true, bottom: true, right: true },
        listeners: {
          move(event) {
            const target = event.target as HTMLElement;
            // Обновляем размер элемента в реальном времени.
            target.style.width = `${event.rect.width}px`;
            target.style.height = `${event.rect.height}px`;

            // Также обновляем позицию, так как изменение размера может сдвигать элемент.
            position.x += event.deltaRect.left;
            position.y += event.deltaRect.top;
            target.style.transform = `translate(${position.x}px, ${position.y}px)`;
          },
          end(event) {
            // Сообщаем родителю новые размер и позицию.
            onUpdate(data.id, {
              x: position.x,
              y: position.y,
              width: event.rect.width,
              height: event.rect.height,
            });
          },
        },
      });

    // Функция очистки: вызывается, когда компонент удаляется.
    // Она "отвязывает" все обработчики interact.js от DOM-элемента, чтобы избежать утечек памяти.
    return () => interact(element).unset();
  }, [data.id, data.x, data.y, data.width, data.height, onUpdate]); // Массив зависимостей.

  // Этот useEffect отвечает за вычисление стилей для внутреннего изображения (эффект "окна").
  useEffect(() => {
    if (!mainImage || !moduleRef.current?.parentElement) {
      return;
    }

    const parentContainer = moduleRef.current.parentElement;
    const containerRect = parentContainer.getBoundingClientRect();

    // Создаем временную картинку в памяти, чтобы узнать ее реальные пропорции.
    const tempImg = new Image();
    tempImg.src = mainImage;
    tempImg.onload = () => {
      // Вычисляем реальные размеры и отступы фоновой картинки после применения 'background-size: contain'.
      const imgRatio = tempImg.width / tempImg.height;
      const containerRatio = containerRect.width / containerRect.height;
      let bgImageWidth: number, bgImageHeight: number;
      if (containerRatio > imgRatio) {
        bgImageHeight = containerRect.height;
        bgImageWidth = bgImageHeight * imgRatio;
      } else {
        bgImageWidth = containerRect.width;
        bgImageHeight = bgImageWidth / imgRatio;
      }
      const bgImageOffsetX = (containerRect.width - bgImageWidth) / 2;
      const bgImageOffsetY = (containerRect.height - bgImageHeight) / 2;

      // Устанавливаем вычисленные стили в состояние. React применит их к <img>.
      setInnerImgStyle({
        position: 'absolute',
        width: `${bgImageWidth}px`,
        height: `${bgImageHeight}px`,
        left: `${-data.x + bgImageOffsetX}px`,
        top: `${-data.y + bgImageOffsetY}px`,
        pointerEvents: 'none',
      });
    };
  }, [mainImage, data.x, data.y]); // Пересчитываем стили, если изменилась картинка или позиция модуля.

  // --- ОБРАБОТЧИКИ КЛИКОВ ---

  // Обработчик клика по самому модулю (не по кнопке).
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Останавливаем "всплытие" события, чтобы не сработали другие клики.
    onBringToFront(data.id); // Просим родителя поднять модуль наверх.
    // Убираем класс 'active' у всех модулей и добавляем его только текущему.
    document.querySelectorAll('.image.active').forEach((el) => el.classList.remove('active'));
    moduleRef.current?.classList.add('active');
  };

  // Обработчик клика по кнопке удаления.
  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // ВАЖНО: чтобы клик по кнопке не считался кликом по модулю.
    onDelete(data.id); // Просим родителя удалить этот модуль.
  };

  // --- РЕНДЕР (JSX) ---

  return (
    <div
      ref={moduleRef}
      className="image"
      style={{
        width: `${data.width}px`,
        height: `${data.height}px`,
        transform: `translate(${data.x}px, ${data.y}px)`,
        zIndex: data.zIndex,
        overflow: 'hidden', // Обрезаем все, что выходит за рамки div (для эффекта "окна").
        backgroundColor: mainImage ? 'transparent' : 'grey',
      }}
      onClick={handleClick}
    >
      {/* Внутренняя картинка, которая и создает эффект. Она рендерится, только если есть mainImage. */}
      {mainImage && <img src={mainImage} style={innerImgStyle} alt="" />}

      {/* Кнопка удаления */}
      <button className="delete-btn" onClick={handleDeleteClick}>
        X
      </button>
    </div>
  );
}

export default Module;
