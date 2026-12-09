import MisAdeudosPage from "./pages/MisAdeudosPage";
import FinanzasPage from "./pages/FinanzasPage";
import ReciboPage from "./pages/ReciboPage";

export const pagosRoutes = [
  { path: "/pagos", element: <MisAdeudosPage /> },
  { path: "/pagos/finanzas", element: <FinanzasPage /> },
  { path: "/pagos/recibo/:idReferencia", element: <ReciboPage /> },
];
