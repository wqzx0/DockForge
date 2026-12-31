import { createRoot } from 'react-dom/client'
import App from './App'
import { storage, fail, set } from './stores/studio'
import './styles/style.css'
const root = createRoot(document.getElementById('root')!)
storage()
  .catch((e) => {
    fail(e)
    set({ saving: 'Save failed' })
  })
  .finally(() => root.render(<App />))
