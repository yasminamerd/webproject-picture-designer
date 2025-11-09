import { BrowserRouter, Routes, Route } from 'react-router-dom'; 
import EditorPage from '../pages/EditorPage';
import AboutPage from '../pages/AboutPage';
import { Navbar } from '../widgets/Navbar';
import { ThemeSwitcher } from '../features/ThemeSwitcher';

function App() {
  return (
    
    <BrowserRouter> 
      <div>
        <Navbar />
        <ThemeSwitcher />
        <Routes>
          <Route path="/" element={<EditorPage />} />
          <Route path="/about" element={<AboutPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
export default App;