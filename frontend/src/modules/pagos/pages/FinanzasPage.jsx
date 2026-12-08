import { useState } from "react";
import { Encabezado } from "../components/Comunes";
import ResumenPanel from "../components/ResumenPanel";
import ConciliacionPanel from "../components/ConciliacionPanel";
import ReferenciasPanel from "../components/ReferenciasPanel";
import AdeudosPanel from "../components/AdeudosPanel";
import CorreccionesPanel from "../components/CorreccionesPanel";
import s from "../Pagos.module.css";

const PESTANAS = [
  { id: "conciliacion", texto: "Conciliación", Panel: ConciliacionPanel },
  { id: "correcciones", texto: "Correcciones", Panel: CorreccionesPanel },
  { id: "referencias", texto: "Referencias", Panel: ReferenciasPanel },
  { id: "adeudos", texto: "Adeudos", Panel: AdeudosPanel },
];

/** Vista de Recursos Financieros: resumen, conciliación bancaria, referencias y adeudos. */
export default function FinanzasPage() {
  const [pestana, setPestana] = useState("conciliacion");
  const [version, setVersion] = useState(0);
  const refrescar = () => setVersion((v) => v + 1);
  const { Panel } = PESTANAS.find((p) => p.id === pestana);

  return (
    <main className={s.pagina}>
      <Encabezado titulo="Pagos · Finanzas" subtitulo="Conciliación bancaria, referencias emitidas y adeudos de alumnos." />
      <ResumenPanel key={`resumen-${version}`} />

      <div className={s.pestanas} role="tablist">
        {PESTANAS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={pestana === p.id}
            className={pestana === p.id ? s.activo : undefined}
            onClick={() => setPestana(p.id)}
          >
            {p.texto}
          </button>
        ))}
      </div>

      <Panel alCambiar={refrescar} />
    </main>
  );
}
