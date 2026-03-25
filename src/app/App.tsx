import { BrowserRouter, Routes, Route } from 'react-router-dom';
import EditorPage from '../pages/EditorPage';
import AboutPage from '../pages/AboutPage';
import { Navbar } from '../widgets/Navbar';
import { AuthProvider } from '../shared/auth/AuthContext';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div>
          <Navbar />
          <Routes>
            <Route path="/" element={<EditorPage />} />
            <Route path="/about" element={<AboutPage />} />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
export default App;
