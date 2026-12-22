import './infrastructure/trustedTypes.js';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { startApp } from './application/startup.js';
import { App } from './ui/App.jsx';
import './ui/app.css';

createRoot(document.getElementById('raiz')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
startApp();
