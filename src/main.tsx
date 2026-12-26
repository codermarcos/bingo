import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { enableOffline } from './offline.ts';
import './styles/global.css';

const root = document.querySelector('#root');
if (!root) throw new Error('O elemento #root não existe na página.');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (import.meta.env.PROD) void enableOffline();
