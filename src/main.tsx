// src/main.tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// Keep a local collection image available when remote photography is unavailable.
document.addEventListener('error', event => {
  const img = event.target
  if (img instanceof HTMLImageElement && img.src.startsWith('https://images.unsplash.com/')) {
    img.src = '/images/aura-caps.webp'
    img.alt = 'Aura custom cap collection'
  }
}, true)

import {loadLanguage} from './i18n/locale'
const mount=()=>ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
const saved=localStorage.getItem('aura_lang')||'en'
loadLanguage(saved).catch(()=>localStorage.removeItem('aura_lang')).then(mount)
