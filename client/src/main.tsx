import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import './index.css'
import './styles/globals.css'
import Router from './app/Router.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router />
    <Toaster position="top-right" />
  </StrictMode>,
)
