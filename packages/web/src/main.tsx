import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { routes } from './routes.tsx'
import { loadAgainIfSignedOut } from './sign-out.ts'
import './styles/index.css'

// How far down each page was is kept with its key. The first one of a visit has none, and all of them would share it: it would open
// as far down as the one before. This one is only its own, and it stays if it is loaded again.
if (!history.state) history.replaceState({ key: `${performance.timeOrigin}` }, '')

loadAgainIfSignedOut()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={createBrowserRouter(routes)} />
  </StrictMode>,
)
