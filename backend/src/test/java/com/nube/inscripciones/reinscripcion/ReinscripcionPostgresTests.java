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
