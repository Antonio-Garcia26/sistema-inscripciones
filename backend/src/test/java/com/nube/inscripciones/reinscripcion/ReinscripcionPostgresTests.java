package com.nube.inscripciones.reinscripcion;

import static org.junit.jupiter.api.Assertions.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
@EnabledIfEnvironmentVariable(named = "REINSCRIPCION_PRUEBAS_POSTGRES", matches = "true")
class ReinscripcionPostgresTests {

    @Autowired JdbcClient db;
    @Autowired ReinscripcionService motor;

    private final String periodo = UUID.randomUUID().toString();

    @Test
    void soloUnAlumnoSeQuedaConElUltimoCupo() throws Exception {
        long grupo = grupo(materia(), "A", 1);
        int participantes = 12;
        var inicio = new CountDownLatch(1);
        List<Callable<String>> intentos = new ArrayList<>();
        for (int i = 0; i < participantes; i++) {
            String alumno = cita("alumno-" + i, -60);
            intentos.add(() -> {
                inicio.await();
                try {
                    var carga = motor.agregar(alumno, periodo, grupo);
                    assertEquals(6, carga.creditos());
                    return alumno;
                } catch (ResponseStatusException error) {
                    assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
                    assertEquals("El grupo ya no tiene cupo", error.getReason());
                    return "";
                }
            });
        }
        var pool = Executors.newFixedThreadPool(participantes);
        try {
            var resultados = intentos.stream().map(pool::submit).toList();
            inicio.countDown();
            List<String> ganadores = new ArrayList<>();
            for (var resultado : resultados) {
                String alumno = resultado.get(15, TimeUnit.SECONDS);
                if (!alumno.isEmpty()) ganadores.add(alumno);
            }
            assertEquals(1, ganadores.size());
            String ganador = ganadores.getFirst();
            assertEquals("FINALIZADA", motor.finalizar(ganador, periodo).estado());
            assertEquals("FINALIZADA", motor.finalizar(ganador, periodo).estado());
            assertEquals(0, motor.consultar(cita("espera", -60), periodo).grupos().getFirst().disponibles());
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void validaVentanaCreditosRepeticionYLiberacion() {
        long materia = materia();
        long grupo = grupo(materia, "A", 1);
        long paralelo = grupo(materia, "B", 1);
        long grupoExtra = grupo(materia(), "C", 1);
        String futuro = cita("futuro", 120);
        String vencido = cita("vencido", -1200);
        String alumno = cita("vigente", -60);
        String suplente = cita("suplente", -60);
        assertEquals(HttpStatus.FORBIDDEN, fallo(() -> motor.agregar(futuro, periodo, grupo)));
        assertEquals(HttpStatus.GONE, fallo(() -> motor.agregar(vencido, periodo, grupo)));
        assertEquals(HttpStatus.CONFLICT, fallo(() -> motor.finalizar(alumno, periodo)));
        motor.agregar(alumno, periodo, grupo);
        assertEquals("Ya elegiste un grupo de esta materia",
            assertThrows(ResponseStatusException.class, () -> motor.agregar(alumno, periodo, paralelo)).getReason());
        assertEquals("La selección excede el máximo de créditos",
            assertThrows(ResponseStatusException.class, () -> motor.agregar(alumno, periodo, grupoExtra)).getReason());
        assertEquals(0, motor.quitar(alumno, periodo, grupo).creditos());
        motor.agregar(suplente, periodo, grupo);
        db.sql("UPDATE reinscripcion.cita SET inicio = clock_timestamp() - interval '20 minutes' WHERE alumno = :alumno")
            .param("alumno", suplente).update();
        assertEquals(6, motor.agregar(alumno, periodo, grupo).creditos());
        db.sql("""
            INSERT INTO reinscripcion.historial (alumno, materia_id, intentos, intentos_max, aprobada)
            VALUES (:alumno, :materia, 2, 2, false)
            """).param("alumno", alumno).param("materia", materia).update();
        assertEquals(HttpStatus.CONFLICT, fallo(() -> motor.finalizar(alumno, periodo)));
    }

    @Test
    void rechazaGruposConHorarioCruzadoYDevuelveElHorario() {
        long manana = grupo(materia(3, "Cálculo"), "A", 5);
        long cruzado = grupo(materia(3, "Física"), "B", 5);
        long tarde = grupo(materia(3, "Química"), "C", 5);
        horario(manana, 1, "07:00", "09:00");
        horario(cruzado, 1, "08:00", "10:00");
        horario(tarde, 1, "09:00", "11:00");
        String alumno = cita("horario", -60);

        var carga = motor.agregar(alumno, periodo, manana);
        var sesion = carga.grupos().stream().filter(g -> g.id() == manana).findFirst().orElseThrow().horario().getFirst();
        assertEquals(new ReinscripcionService.Sesion(1, "07:00", "09:00", "A1"), sesion);
        assertEquals("El horario se cruza con Cálculo",
            assertThrows(ResponseStatusException.class, () -> motor.agregar(alumno, periodo, cruzado)).getReason());
        assertEquals(6, motor.agregar(alumno, periodo, tarde).creditos());
    }

    @Test
    void inscribeUnBloqueCompletoONadaSiAlgunGrupoFalla() {
        long algebra = materia(3, "Álgebra");
        long dibujo = materia(3, "Dibujo");
        long bloqueLibre = bloque("A", grupo(algebra, "A", 5), grupo(dibujo, "A", 5));
        long bloqueLleno = bloque("B", grupo(algebra, "B", 5), grupo(dibujo, "B", 0));
        String alumno = cita("bloques", -60);

        var fallo = assertThrows(ResponseStatusException.class, () -> motor.inscribirBloque(alumno, periodo, bloqueLleno));
        assertEquals("No se pudo inscribir el bloque B: El grupo ya no tiene cupo", fallo.getReason());
        assertEquals(0, motor.consultar(alumno, periodo).creditos());

        var carga = motor.inscribirBloque(alumno, periodo, bloqueLibre);
        assertEquals("FINALIZADA", carga.estado());
        assertEquals(6, carga.creditos());
        assertEquals(List.of("B", "A"), List.of(carga.bloques().get(1).clave(), carga.bloques().get(0).clave()));
    }

    @Test
    void soloMuestraEInscribeBloquesDelSemestreDeLaCita() {
        long redes = materia(3, "Redes");
        long web = materia(3, "Web");
        long sexto = bloque("6A", grupo(redes, "6A", 5));
        long octavo = bloque("8A", grupo(web, "8A", 5));
        db.sql("UPDATE reinscripcion.bloque SET semestre = CASE id WHEN :sexto THEN 6 ELSE 8 END WHERE id IN (:sexto, :octavo)")
            .param("sexto", sexto).param("octavo", octavo).update();
        String alumno = cita("semestre", -60);
        db.sql("UPDATE reinscripcion.cita SET semestre = 8, creditos_min = 3, creditos_max = 3 WHERE alumno = :alumno").param("alumno", alumno).update();

        var carga = motor.consultar(alumno, periodo);
        assertEquals(8, carga.semestre());
        assertEquals(List.of("8A"), carga.bloques().stream().map(ReinscripcionService.BloqueOpcion::clave).toList());
        assertEquals(List.of("Web"), carga.grupos().stream().map(ReinscripcionService.Opcion::materia).toList());
        assertEquals(HttpStatus.NOT_FOUND, fallo(() -> motor.inscribirBloque(alumno, periodo, sexto)));
        assertEquals(3, motor.inscribirBloque(alumno, periodo, octavo).creditos());
    }

    private long bloque(String clave, long... grupos) {
        long id = db.sql("INSERT INTO reinscripcion.bloque (periodo, clave) VALUES (:periodo, :clave) RETURNING id")
            .param("periodo", periodo).param("clave", clave).query(Long.class).single();
        for (long grupo : grupos) {
            db.sql("INSERT INTO reinscripcion.bloque_grupo (bloque_id, grupo_id) VALUES (:bloque, :grupo)")
                .param("bloque", id).param("grupo", grupo).update();
        }
        return id;
    }

    private void horario(long grupo, int dia, String inicio, String fin) {
        db.sql("""
            INSERT INTO reinscripcion.horario (grupo_id, dia, hora_inicio, hora_fin, aula)
            VALUES (:grupo, :dia, :inicio::time, :fin::time, 'A1')
            """).param("grupo", grupo).param("dia", dia).param("inicio", inicio).param("fin", fin).update();
    }

    private long materia(int creditos, String nombre) {
        return db.sql("INSERT INTO reinscripcion.materia (nombre, creditos) VALUES (:nombre, :creditos) RETURNING id")
            .param("nombre", nombre).param("creditos", creditos).query(Long.class).single();
    }

    private HttpStatus fallo(Runnable operacion) {
        return HttpStatus.valueOf(assertThrows(ResponseStatusException.class, operacion::run).getStatusCode().value());
    }

    private String cita(String nombre, int segundos) {
        String alumno = periodo + "-" + nombre;
        db.sql("""
            INSERT INTO reinscripcion.cita (alumno, periodo, inicio, creditos_min, creditos_max)
            VALUES (:alumno, :periodo, clock_timestamp() + :segundos * interval '1 second', 6, 6)
            """).param("alumno", alumno).param("periodo", periodo).param("segundos", segundos).update();
        return alumno;
    }

    private long materia() {
        return db.sql("INSERT INTO reinscripcion.materia (nombre, creditos) VALUES ('Prueba', 6) RETURNING id")
            .query(Long.class).single();
    }

    private long grupo(long materia, String clave, int cupo) {
        return db.sql("""
            INSERT INTO reinscripcion.grupo (periodo, materia_id, clave, cupo)
            VALUES (:periodo, :materia, :clave, :cupo) RETURNING id
            """).param("periodo", periodo).param("materia", materia).param("clave", clave).param("cupo", cupo)
            .query(Long.class).single();
    }
}
