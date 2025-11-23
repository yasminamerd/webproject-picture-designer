import { useState } from 'react';
import Module, { ModuleData } from '../features/Module'; 

// --- КОМПОНЕНТ СТРАНИЦЫ РЕДАКТОРА ---

// Это главный компонент-страница, который управляет всем состоянием редактора:
// фоновым изображением и списком всех интерактивных модулей.
function EditorPage() {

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
      x: 50, y: 50, width: 150, height: 150, 
      zIndex: nextZIndex // Присваиваем текущее максимальное значение z-index.
    };
    // Обновляем состояние 'modules', добавляя новый модуль в конец массива.
    // `...currentModules` - это "спред" оператор, он копирует все старые модули.
    setModules(currentModules => [...currentModules, newModule]);
    // Увеличиваем счетчик z-index для следующего модуля.
    setNextZIndex(prevZ => prevZ + 1);
  };

  // Функция для обновления свойств существующего модуля (например, позиции или размера).
  // Эту функцию мы передаем в дочерний компонент `Module`.
  const updateModule = (id: number, newProps: Partial<ModuleData>) => {
    setModules(currentModules =>
      // Проходим по всему массиву модулей.
      currentModules.map(m => 
        // Если ID модуля совпадает с тем, который нужно обновить...
        (m.id === id ? { ...m, ...newProps } : m) // ...создаем новый объект, объединяя старые и новые свойства.
        // В противном случае, возвращаем модуль без изменений.
      )
    );
  };

  // Функция для удаления модуля из массива.
  const deleteModule = (id: number) => {
    // Обновляем состояние, оставляя в массиве только те модули, чьи ID не совпадают с удаляемым.
    setModules(currentModules => currentModules.filter(m => m.id !== id));
  };
  
  // Функция для перемещения модуля на передний план.
  const bringToFront = (id: number) => {
    // Просто обновляем zIndex модуля, присваивая ему следующее значение из счетчика.
    updateModule(id, { zIndex: nextZIndex });
    // Увеличиваем счетчик для следующего элемента, который будет поднят.
    setNextZIndex(prevZ => prevZ + 1);
  };
  

  // --- РЕНДЕР (JSX) ---
  
  return (
    // Главный div-контейнер страницы
    <div className="app">
      {/* Элемент для выбора файла */}
      <input 
        id="fileLoader" 
        type="file" 
        accept="image/*" 
        onChange={handleFileChange} 
      />
      {/* Кнопка для добавления нового модуля */}
      <button id="createButton" onClick={addModule}>
        <img src="/fileadd.png" alt="Add Module" />
      </button>
      
      {/* Контейнер, в котором отображается фоновое изображение */}
      <div id="mainPhotoDisplay" style={{ backgroundImage: mainImage ? `url(${mainImage})` : 'none' }}>
        
        {/* Полупрозрачное затемнение, которое появляется вместе с фоновой картинкой */}
        {mainImage && <div id="darkOverlay" style={{ display: 'block' }}></div>}
        
        {/* Проходим по массиву 'modules' и для каждого элемента рендерим компонент <Module> */}
        {modules.map(module => (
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
  );
}

export default EditorPage;