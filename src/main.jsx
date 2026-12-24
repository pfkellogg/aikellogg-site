import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { loadLang } from './course/i18n.js'
import SHRUB from './course/shrub.json'

// the SHRUB course in the learner's language (src/course/i18n.js), then the site
loadLang(SHRUB).finally(() => createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
))
