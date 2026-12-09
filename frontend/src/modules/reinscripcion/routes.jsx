import CourseLoadModule from './components/course-load-module.jsx'
import ReinscriptionLobby from './components/reinscription-lobby.jsx'

export default function ReinscripcionRoutes() {
  return window.location.pathname.replace(/\/+$/, '') === '/carga'
    ? <CourseLoadModule />
    : <ReinscriptionLobby />
}

