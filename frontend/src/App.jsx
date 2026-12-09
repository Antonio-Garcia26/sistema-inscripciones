import AuthRoutes from './modules/auth/routes.jsx'
import PortalAlumnoRoutes from './modules/portal-alumno/routes.jsx'
import ReinscripcionRoutes from './modules/reinscripcion/routes.jsx'

export default function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'

  if (path === '/portal') {
    return <AuthRoutes />
  }

  if (path === '/portal/inicio') {
    return <PortalAlumnoRoutes />
  }

  return <ReinscripcionRoutes />
}

