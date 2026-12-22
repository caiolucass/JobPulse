import './lib/confianca.js';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.jsx';
import { iniciar } from './acoes.js';
import './app.css';

createRoot(document.getElementById('raiz')).render(<StrictMode><App /></StrictMode>);
iniciar();
