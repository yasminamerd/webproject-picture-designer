import Module, { ModuleData } from '../features/Module';
import domtoimage from 'dom-to-image';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../shared/auth/AuthContext';
import { keycloak } from '../shared/auth/keycloakClient';
import { AddIcon } from '../shared/assets/icons/AddIcon';
import {
  type ContentCrop,
  dataUrlToContainPng,
  getContainBox,
  getPaddingBoxSize,
} from '../shared/lib/photoContain';

const ELEMENTS_VERSION = 2 as const;

/** Что кладём в JSONB elements: геометрия модулей; полный data URL фона в БД не храним (есть превью-файл). */
type ElementsPayload = {
  version: typeof ELEMENTS_VERSION;
  mainImage: string | null;
  modules: ModuleData[];
};

// Ответ GET /api/compositions — превью по imageUrl; elements хранятся в БД для REST/отчёта.
type CompositionItem = {
  id: string;
  createdAt: string;
  title: string;
  imageUrl: string;
  moduleImages?: { moduleId: number; imageUrl: string }[];
};

function buildElementsPayload(modules: ModuleData[]): ElementsPayload {
  return { version: ELEMENTS_VERSION, mainImage: null, modules };
}

function loadImageFromDataUrl(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('failed to load snapshot image'));
    img.src = dataUrl;
  });
}

/**
 * Fallback: обрезка dom-to-image снимка по contain (один масштаб по ширине padding-box).
 */
async function cropSnapshotToContain(
  dataUrl: string,
  containerLayout: { width: number; height: number },
  mainImageDataUrl: string,
): Promise<{ dataUrl: string; crop: ContentCrop } | null> {
  let tempImg: HTMLImageElement;
  try {
    tempImg = await loadImageFromDataUrl(mainImageDataUrl);
  } catch {
    return null;
  }
  const imgW = tempImg.naturalWidth;
  const imgH = tempImg.naturalHeight;
  if (imgW === 0 || imgH === 0) {
    return null;
  }

  const { offsetX, offsetY, bgW, bgH } = getContainBox(
    containerLayout.width,
    containerLayout.height,
    imgW,
    imgH,
  );

  const snapshot = await loadImageFromDataUrl(dataUrl);
  const snapW = snapshot.naturalWidth;
  const snapH = snapshot.naturalHeight;
  if (snapW === 0 || snapH === 0) {
    return null;
  }

  const scale = snapW / containerLayout.width;
  const cropLeft = Math.round(offsetX * scale);
  const cropTop = Math.round(offsetY * scale);
  const cropW = Math.min(Math.round(bgW * scale), snapW - cropLeft);
  const cropH = Math.min(Math.round(bgH * scale), snapH - cropTop);

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, cropW);
  canvas.height = Math.max(1, cropH);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return null;
  }
  ctx.drawImage(snapshot, cropLeft, cropTop, cropW, cropH, 0, 0, canvas.width, canvas.height);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    crop: { offsetX, offsetY, contentW: bgW, contentH: bgH },
  };
}

type ContainerLayout = { width: number; height: number };

/**
 * Снимки блоков из того же PNG, что и общее превью (dom-to-image по модулю даёт пустые файлы из‑за transform + img).
 * containerLayout — padding-box `#mainPhotoDisplay` (clientWidth/Height). Один масштаб css→битмап.
 */
async function extractModuleImagesFromMainPng(
  dataUrl: string,
  containerLayout: ContainerLayout,
  modules: ModuleData[],
  contentCrop: ContentCrop | null,
): Promise<{ moduleId: number; imageData: string }[]> {
  const img = await loadImageFromDataUrl(dataUrl);
  const cw = img.naturalWidth;
  const ch = img.naturalHeight;
  if (cw === 0 || ch === 0) return [];

  const full = document.createElement('canvas');
  full.width = cw;
  full.height = ch;
  const fctx = full.getContext('2d');
  if (!fctx) return [];
  fctx.drawImage(img, 0, 0);

  const out: { moduleId: number; imageData: string }[] = [];
  for (const m of modules) {
    let sx: number;
    let sy: number;
    let sw: number;
    let sh: number;
    if (contentCrop) {
      const { offsetX, offsetY, contentW } = contentCrop;
      const scale = cw / contentW;
      const relX = m.x - offsetX;
      const relY = m.y - offsetY;
      sx = Math.round(relX * scale);
      sy = Math.round(relY * scale);
      sw = Math.round(m.width * scale);
      sh = Math.round(m.height * scale);
    } else {
      const scale = cw / containerLayout.width;
      sx = Math.round(m.x * scale);
      sy = Math.round(m.y * scale);
      sw = Math.round(m.width * scale);
      sh = Math.round(m.height * scale);
    }

    const left = Math.max(0, sx);
    const top = Math.max(0, sy);
    const right = Math.min(cw, sx + sw);
    const bottom = Math.min(ch, sy + sh);
    const w = right - left;
    const h = bottom - top;
    if (w <= 0 || h <= 0) continue;

    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) continue;
    ctx.drawImage(full, left, top, w, h, 0, 0, w, h);
    out.push({ moduleId: m.id, imageData: c.toDataURL('image/png') });
  }
  return out;
}

/** Объединённый bbox модулей в координатах растра `dataUrl` (как в extractModuleImagesFromMainPng). */
function getModuleUnionRectInExportPixels(
  layout: ContainerLayout,
  modules: ModuleData[],
  contentCrop: ContentCrop | null,
  imgW: number,
  imgH: number,
): { left: number; top: number; width: number; height: number } | null {
  if (modules.length === 0 || imgW <= 0 || imgH <= 0) return null;

  let minL = Infinity;
  let minT = Infinity;
  let maxR = -Infinity;
  let maxB = -Infinity;

  for (const m of modules) {
    let sx: number;
    let sy: number;
    let sw: number;
    let sh: number;
    if (contentCrop) {
      const { offsetX, offsetY, contentW } = contentCrop;
      const scale = imgW / contentW;
      const relX = m.x - offsetX;
      const relY = m.y - offsetY;
      sx = Math.round(relX * scale);
      sy = Math.round(relY * scale);
      sw = Math.round(m.width * scale);
      sh = Math.round(m.height * scale);
    } else {
      const scale = imgW / layout.width;
      sx = Math.round(m.x * scale);
      sy = Math.round(m.y * scale);
      sw = Math.round(m.width * scale);
      sh = Math.round(m.height * scale);
    }
    minL = Math.min(minL, sx);
    minT = Math.min(minT, sy);
    maxR = Math.max(maxR, sx + sw);
    maxB = Math.max(maxB, sy + sh);
  }

  if (!Number.isFinite(minL)) return null;

  const left = Math.max(0, minL);
  const top = Math.max(0, minT);
  const right = Math.min(imgW, maxR);
  const bottom = Math.min(imgH, maxB);
  const width = Math.max(1, right - left);
  const height = Math.max(1, bottom - top);
  return { left, top, width, height };
}

/** Главное превью в БД — только область «окон» модулей, без остального полотна. */
async function cropExportToModuleUnion(
  dataUrl: string,
  layout: ContainerLayout,
  modules: ModuleData[],
  contentCrop: ContentCrop | null,
): Promise<string> {
  const img = await loadImageFromDataUrl(dataUrl);
  const cw = img.naturalWidth;
  const ch = img.naturalHeight;
  const rect = getModuleUnionRectInExportPixels(layout, modules, contentCrop, cw, ch);
  if (!rect) return dataUrl;

  const canvas = document.createElement('canvas');
  canvas.width = rect.width;
  canvas.height = rect.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.drawImage(img, rect.left, rect.top, rect.width, rect.height, 0, 0, rect.width, rect.height);
  return canvas.toDataURL('image/png');
}

// --- КОМПОНЕНТ СТРАНИЦЫ РЕДАКТОРА ---

// Это главный компонент-страница, который управляет всем состоянием редактора:
// фоновым изображением и списком всех интерактивных модулей.
function EditorPage() {
  const auth = useAuth();

  const [savedList, setSavedList] = useState<CompositionItem[]>([]);
  const [preview, setPreview] = useState<CompositionItem | null>(null);
  // Панель «Сохранённые» по умолчанию скрыта — открывается кнопкой или после успешного сохранения.
  const [savedPanelOpen, setSavedPanelOpen] = useState(false);

  // Загрузка списка через GET /api/compositions (Bearer) — демонстрация REST для зачёта.
  const loadCompositions = useCallback(async () => {
    if (!auth.ready || !auth.authenticated) {
      setSavedList([]);
      return;
    }
    try {
      await auth.updateToken(30);
    } catch {
      return;
    }
    const token = keycloak.token;
    if (!token) return;
    const res = await fetch('/api/compositions', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const data = (await res.json()) as CompositionItem[];
    setSavedList(Array.isArray(data) ? data : []);
  }, [auth]);

  useEffect(() => {
    void loadCompositions();
  }, [loadCompositions]);

  const saveComposition = async () => {
    const node = document.getElementById('mainPhotoDisplay');
    if (!node) return;

    const layout = getPaddingBoxSize(node);
    const rect = node.getBoundingClientRect();
    /** Совпадает с `#mainPhotoDisplay { background-color }` — убирает прозрачные поля и «шахматку» в PNG. */
    const mainPhotoBg = '#555555';

    let dataUrl: string;
    let contentCrop: ContentCrop | null = null;

    document.body.classList.add('editor-exporting');
    try {
      if (mainImage) {
        try {
          const raster = await dataUrlToContainPng(mainImage, layout.width, layout.height);
          dataUrl = raster.dataUrl;
          contentCrop = raster.crop;
        } catch (e) {
          console.warn('canvas contain export, fallback dom-to-image', e);
          const snap = await domtoimage.toPng(node, {
            width: rect.width,
            height: rect.height,
            bgcolor: mainPhotoBg,
            style: { margin: '0' },
            filter: (n: Node) => n instanceof HTMLElement && n.classList.contains('delete-btn'),
          });
          const cropped = await cropSnapshotToContain(snap, layout, mainImage);
          if (cropped) {
            dataUrl = cropped.dataUrl;
            contentCrop = cropped.crop;
          } else {
            dataUrl = snap;
            contentCrop = null;
          }
        }
      } else {
        dataUrl = await domtoimage.toPng(node, {
          width: rect.width,
          height: rect.height,
          bgcolor: mainPhotoBg,
          style: { margin: '0' },
          filter: (n: Node) => n instanceof HTMLElement && n.classList.contains('delete-btn'),
        });
      }
    } catch (e) {
      console.error(e);
      alert('Не удалось снять снимок с редактора.');
      return;
    } finally {
      document.body.classList.remove('editor-exporting');
    }

    if (!auth.authenticated) {
      alert('Сначала войди через Keycloak (кнопка «Войти» сверху).');
      return;
    }

    try {
      await auth.updateToken(30);
    } catch {
      alert('Сессия истекла. Нажми «Войти» ещё раз.');
      return;
    }

    // После updateToken в React state токен может обновиться с задержкой — берём из keycloak-js.
    const token = keycloak.token;
    if (!token) {
      alert('Нет токена. Обнови страницу и войди снова.');
      return;
    }

    try {
      let moduleImages: { moduleId: number; imageData: string }[] = [];
      try {
        moduleImages = await extractModuleImagesFromMainPng(dataUrl, layout, modules, contentCrop);
      } catch (e) {
        console.warn('module crops from main PNG', e);
      }

      const imageDataForUpload =
        modules.length > 0
          ? await cropExportToModuleUnion(dataUrl, layout, modules, contentCrop)
          : dataUrl;

      const res = await fetch('/api/compositions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: 'composition',
          imageData: imageDataForUpload,
          elements: buildElementsPayload(modules),
          moduleImages,
        }),
      });
      if (!res.ok) {
        const extra = res.status === 401 ? ' Сервер отклонил токен (401).' : '';
        alert(
          `Не удалось сохранить.${extra} Перезапусти Docker (API + Keycloak) и обнови страницу.`,
        );
        return;
      }
      alert('Композиция сохранена!');
      setSavedPanelOpen(true);
      await loadCompositions();
    } catch (err) {
      console.error(err);
      alert('Ошибка сети при сохранении.');
    }
  };

  // --- СОСТОЯНИЕ (STATE) ---

  // Состояние для хранения URL фонового изображения.
  // Изначально null, после загрузки файла здесь будет строка base64.
  const [mainImage, setMainImage] = useState<string | null>(null);

  // Состояние, хранящее массив всех модулей на экране.
  // Каждый элемент массива - это объект, соответствующий интерфейсу ModuleData.
  const [modules, setModules] = useState<ModuleData[]>([]);

  // Состояние-счетчик для z-index. Помогает легко выносить модули на передний план.
  // Каждый новый или поднятый модуль получит следующее значение из этого счетчика.
  const [nextZIndex, setNextZIndex] = useState(1);

  // --- ФУНКЦИИ-ОБРАБОТЧИКИ (HANDLERS) ---

  // Функция, которая срабатывает при выборе файла в <input type="file">.
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    // Получаем первый выбранный файл.
    const file = event.target.files?.[0];
    if (file) {
      // Используем FileReader для чтения файла в формате base64 (Data URL).
      const reader = new FileReader();
      // Когда чтение завершено, результат (URL картинки) записывается в состояние mainImage.
      reader.onload = (e) => {
        if (e.target && typeof e.target.result === 'string') {
          setMainImage(e.target.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      // Если пользователь отменил выбор файла, сбрасываем изображение.
      setMainImage(null);
    }
  };

  // Функция для добавления нового модуля в массив.
  const addModule = () => {
    // Создаем объект для нового модуля с начальными параметрами.
    const newModule: ModuleData = {
      id: Date.now(), // Используем timestamp как уникальный ID.
      x: 50,
      y: 50,
      width: 150,
      height: 150,
      zIndex: nextZIndex, // Присваиваем текущее максимальное значение z-index.
    };
    // Обновляем состояние 'modules', добавляя новый модуль в конец массива.
    // `...currentModules` - это "спред" оператор, он копирует все старые модули.
    setModules((currentModules) => [...currentModules, newModule]);
    // Увеличиваем счетчик z-index для следующего модуля.
    setNextZIndex((prevZ) => prevZ + 1);
  };

  // Функция для обновления свойств существующего модуля (например, позиции или размера).
  // Эту функцию мы передаем в дочерний компонент `Module`.
  const updateModule = (id: number, newProps: Partial<ModuleData>) => {
    setModules((currentModules) =>
      // Проходим по всему массиву модулей.
      currentModules.map(
        (m) =>
          // Если ID модуля совпадает с тем, который нужно обновить...
          m.id === id ? { ...m, ...newProps } : m, // ...создаем новый объект, объединяя старые и новые свойства.
        // В противном случае, возвращаем модуль без изменений.
      ),
    );
  };

  // Функция для удаления модуля из массива.
  const deleteModule = (id: number) => {
    // Обновляем состояние, оставляя в массиве только те модули, чьи ID не совпадают с удаляемым.
    setModules((currentModules) => currentModules.filter((m) => m.id !== id));
  };

  // Функция для перемещения модуля на передний план.
  const bringToFront = (id: number) => {
    // Просто обновляем zIndex модуля, присваивая ему следующее значение из счетчика.
    updateModule(id, { zIndex: nextZIndex });
    // Увеличиваем счетчик для следующего элемента, который будет поднят.
    setNextZIndex((prevZ) => prevZ + 1);
  };

  // --- РЕНДЕР (JSX) ---

  return (
    // Главный div-контейнер страницы
    <div className="app">
      {auth.ready && auth.authenticated && (
        <button
          type="button"
          onClick={() => setSavedPanelOpen((v) => !v)}
          style={{
            position: 'absolute',
            top: '1.5rem',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 100,
            padding: '6px 12px',
            cursor: 'pointer',
            backgroundColor: 'var(--button-bg-color)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-color)',
            borderRadius: '6px',
          }}
        >
          {savedPanelOpen ? 'Скрыть сохранённые' : 'Сохранённые'}
        </button>
      )}

      {auth.ready && auth.authenticated && savedPanelOpen && (
        <aside className="editor-saved-panel" aria-label="Сохранённые композиции">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '0.5rem',
            }}
          >
            <h3 style={{ margin: 0 }}>Сохранённые</h3>
            <button
              type="button"
              aria-label="Закрыть панель"
              onClick={() => setSavedPanelOpen(false)}
              style={{
                cursor: 'pointer',
                border: 'none',
                background: 'transparent',
                fontSize: '1.25rem',
                lineHeight: 1,
                color: 'var(--text-color)',
              }}
            >
              ×
            </button>
          </div>
          {savedList.length === 0 ? (
            <p style={{ margin: 0, opacity: 0.85 }}>Пока нет — сохрани композицию кнопкой ниже.</p>
          ) : (
            <ul className="editor-saved-list">
              {savedList.map((c) => (
                <li key={c.id} onClick={() => setPreview(c)} title="Показать превью">
                  <strong>{c.title || 'Без названия'}</strong>
                  <div style={{ opacity: 0.85, fontSize: '0.8rem' }}>
                    {new Date(c.createdAt).toLocaleString('ru-RU')}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      )}

      {preview && (
        <div
          className="editor-preview-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreview(null)}
        >
          <button type="button" className="editor-preview-close" onClick={() => setPreview(null)}>
            Закрыть
          </button>
          <img
            src={preview.imageUrl}
            alt={preview.title || 'Превью'}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* Элемент для выбора файла */}
      <input id="fileLoader" type="file" accept="image/*" onChange={handleFileChange} />
      {/* Кнопка для добавления нового модуля */}
      <button id="createButton" type="button" onClick={addModule} aria-label="Добавить модуль">
        <AddIcon width={40} height={40} aria-hidden />
      </button>

      <button onClick={saveComposition} style={{ marginLeft: '10px' }}>
        Сохранить композицию
      </button>

      {/* Полотно центрируется обёрткой (flex), без transform на #mainPhotoDisplay — для корректного PNG. */}
      <div className="editor-canvas-wrap">
        <div
          id="mainPhotoDisplay"
          style={{ backgroundImage: mainImage ? `url(${mainImage})` : 'none' }}
        >
          {/* Полупрозрачное затемнение, которое появляется вместе с фоновой картинкой */}
          {mainImage && <div id="darkOverlay" style={{ display: 'block' }}></div>}

          {/* Проходим по массиву 'modules' и для каждого элемента рендерим компонент <Module> */}
          {modules.map((module) => (
            <Module
              key={module.id} // `key` - обязательный атрибут для React при рендеринге списков.
              data={module} // Передаем данные конкретного модуля.
              mainImage={mainImage} // Передаем URL фоновой картинки.
              // Передаем наши функции-обработчики в дочерний компонент, чтобы он мог "общаться" с родителем.
              onUpdate={updateModule}
              onDelete={deleteModule}
              onBringToFront={bringToFront}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default EditorPage;
