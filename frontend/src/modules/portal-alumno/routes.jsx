import StudentPortal from "./components/student-portal";

export default StudentPortal;

export const portalAlumnoRoutes = [
  { path: "/alumno", element: <StudentPortal showDashboard /> },
];
