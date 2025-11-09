import { useEffect, useRef, useState } from 'react';
import interact from 'interactjs';
import type { InteractEvent } from '@interactjs/types';

export interface ModuleData { id: number; x: number; y: number; width: number; height: number; zIndex: number; }
interface ModuleProps { data: ModuleData; mainImage: string | null; onUpdate: (id: number, newProps: Partial<ModuleData>) => void; onDelete: (id: number) => void; onBringToFront: (id: number) => void; }

function Module({ data, mainImage, onUpdate, onDelete, onBringToFront }: ModuleProps) {
  const moduleRef = useRef<HTMLDivElement>(null);
  const [innerImgStyle, setInnerImgStyle] = useState<React.CSSProperties>({});

  useEffect(() => {
    const element = moduleRef.current;
    if (!element) return;
    element.style.transform = `translate(${data.x}px, ${data.y}px)`;
    element.style.width = `${data.width}px`;
    element.style.height = `${data.height}px`;

    const position = { x: data.x, y: data.y };

    interact(element)
      .draggable({
        ignoreFrom: '.delete-btn',
        listeners: {
          move(event: InteractEvent) {
            position.x += event.dx;
            position.y += event.dy;
            (event.target as HTMLElement).style.transform = `translate(${position.x}px, ${position.y}px)`;
          },
          end() { onUpdate(data.id, { x: position.x, y: position.y }); }
        }
      })
      .resizable({
        ignoreFrom: '.delete-btn',
        edges: { top: true, left: true, bottom: true, right: true },
        listeners: {
          move(event) {
            const target = event.target as HTMLElement;
            target.style.width = `${event.rect.width}px`;
            target.style.height = `${event.rect.height}px`;
            position.x += event.deltaRect.left;
            position.y += event.deltaRect.top;
            target.style.transform = `translate(${position.x}px, ${position.y}px)`;
          },
          end(event) {
            onUpdate(data.id, {
              x: position.x, y: position.y,
              width: event.rect.width, height: event.rect.height
            });
          }
        }
      });
    return () => interact(element).unset();
    // ИСПРАВЛЕНИЕ ЗДЕСЬ: Правильный массив зависимостей
  }, [data.id, data.x, data.y, data.width, data.height, onUpdate]);

  useEffect(() => {
    if (!mainImage || !moduleRef.current?.parentElement) { return; }
    const parentContainer = moduleRef.current.parentElement;
    const containerRect = parentContainer.getBoundingClientRect();
    const tempImg = new Image();
    tempImg.src = mainImage;
    tempImg.onload = () => {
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
      setInnerImgStyle({
        position: 'absolute', width: `${bgImageWidth}px`, height: `${bgImageHeight}px`,
        left: `${-data.x + bgImageOffsetX}px`, top: `${-data.y + bgImageOffsetY}px`,
        pointerEvents: 'none',
      });
    };
  }, [mainImage, data.x, data.y]);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onBringToFront(data.id);
    document.querySelectorAll('.image.active').forEach(el => el.classList.remove('active'));
    moduleRef.current?.classList.add('active');
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(data.id);
  };

  return (
    <div
      ref={moduleRef}
      className="image"
      style={{
        width: `${data.width}px`, height: `${data.height}px`,
        transform: `translate(${data.x}px, ${data.y}px)`, zIndex: data.zIndex,
        overflow: 'hidden', backgroundColor: mainImage ? 'transparent' : 'grey'
      }}
      onClick={handleClick}
    >
      {mainImage && (<img src={mainImage} style={innerImgStyle} alt="" />)}
      <button className="delete-btn" onClick={handleDeleteClick}>X</button>
    </div>
  );
}

export default Module;