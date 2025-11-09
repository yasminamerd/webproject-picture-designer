import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import '../main.css';


const container = document.getElementById('root');
if (container) {
  const root = ReactDOM.createRoot(container);
  root.render(
    <React.StrictMode>
      <App /> { /*Просто рендерим App */}
    </React.StrictMode>
  );
}