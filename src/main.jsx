import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { loadLang, tx } from './course/i18n.js'
import COURSES from './course/courses.js'
import { setWords } from './course/checks.js'

// the courses in the learner's language first (src/course/i18n.js), then the site: its modules' words are made as they load
setWords(tx)
loadLang(COURSES).catch(() => {}).then(() => import('./App.jsx')).then(({ default: App }) => createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
))
