import { createRoot } from 'react-dom/client'
import '@fontsource/lilita-one/latin-400.css'
import '@fontsource-variable/nunito'
import '@fontsource/caveat-brush/latin-400.css'
import './style.css'
import './play.css'
import { App } from './main'

createRoot(document.getElementById('root')!).render(<App/>)
