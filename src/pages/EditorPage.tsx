import { useState } from 'react';
import Module, { ModuleData } from '../features/Module'; 

function EditorPage() {
  const [mainImage, setMainImage] = useState<string | null>(null);
  const [modules, setModules] = useState<ModuleData[]>([]);
  const [nextZIndex, setNextZIndex] = useState(1);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target && typeof e.target.result === 'string') {
          setMainImage(e.target.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setMainImage(null);
    }
  };

  const addModule = () => {
    const newModule: ModuleData = { id: Date.now(), x: 50, y: 50, width: 150, height: 150, zIndex: nextZIndex };
    setModules(currentModules => [...currentModules, newModule]);
    setNextZIndex(prevZ => prevZ + 1);
  };

  const updateModule = (id: number, newProps: Partial<ModuleData>) => {
    setModules(currentModules =>
      currentModules.map(m => (m.id === id ? { ...m, ...newProps } : m))
    );
  };

  const deleteModule = (id: number) => {
    setModules(currentModules => currentModules.filter(m => m.id !== id));
  };
  
  const bringToFront = (id: number) => {
    updateModule(id, { zIndex: nextZIndex });
    setNextZIndex(prevZ => prevZ + 1);
  };
  
  return (
    <div className="app">
      <input 
        id="fileLoader" 
        type="file" 
        accept="image/*" 
        onChange={handleFileChange} 
      />
      <button id="createButton" onClick={addModule}>
        <img src="/fileadd.png" alt="Add Module" />
      </button>
      
      <div id="mainPhotoDisplay" style={{ backgroundImage: mainImage ? `url(${mainImage})` : 'none' }}>
        {mainImage && <div id="darkOverlay" style={{ display: 'block' }}></div>}
        {modules.map(module => (
          <Module
            key={module.id}
            data={module}
            mainImage={mainImage}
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