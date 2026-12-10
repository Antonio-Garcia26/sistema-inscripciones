package com.nube.inscripciones.pagos.controller;

import com.nube.inscripciones.pagos.dto.*;
import com.nube.inscripciones.pagos.service.ConciliacionService;
import com.nube.inscripciones.pagos.service.PagosService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * API del módulo de Pagos (Equipo 5). Contrato completo en {@code docs/api/pagos.md}.
 *
 * Seguridad: cuando el Equipo 1 integre JWT se agregará {@code @PreAuthorize} por endpoint
 * (ALUMNO para estado de cuenta/referencias, FINANZAS para adeudos y conciliación).
 */
@RestController
@RequestMapping("/api/pagos")
@RequiredArgsConstructor
public class PagosController {

    private final PagosService pagosService;
    private final ConciliacionService conciliacionService;

    // ------------------------------------------------------------------ alumno

    @GetMapping("/alumnos/{numeroControl}/estado-cuenta")
    public EstadoCuentaDTO estadoCuenta(@PathVariable String numeroControl) {
        return pagosService.estadoCuenta(numeroControl);
    }

    @GetMapping("/alumnos/{numeroControl}/tiene-adeudos")
    public TieneAdeudosDTO tieneAdeudos(@PathVariable String numeroControl) {
        return pagosService.tieneAdeudos(numeroControl);
    }

    // ------------------------------------------------------------------ adeudos

    @GetMapping("/adeudos")
    public List<AdeudoDTO> listarAdeudos(
        @RequestParam(required = false) String numeroControl,
        @RequestParam(required = false) Boolean pagado
    ) {
        return pagosService.listarAdeudos(numeroControl, pagado);
    }

    @PostMapping("/adeudos")
    @ResponseStatus(HttpStatus.CREATED)
    public AdeudoDTO crearAdeudo(@RequestBody CrearAdeudoRequest request) {
        return pagosService.crearAdeudo(request);
    }

    // ------------------------------------------------------------------ referencias

    @PostMapping("/referencias")
    public ReferenciaDTO emitirReferencia(@RequestBody EmitirReferenciaRequest request) {
        return pagosService.emitirReferencia(request);
    }

    @GetMapping("/referencias")
    public List<ReferenciaDTO> buscarReferencias(
        @RequestParam(required = false) String estatus,
        @RequestParam(required = false) String numeroControl
    ) {
        return pagosService.buscarReferencias(estatus, numeroControl);
    }

    @GetMapping("/referencias/{idReferencia}")
    public ReferenciaDTO obtenerReferencia(@PathVariable Integer idReferencia) {
        return pagosService.obtenerReferencia(idReferencia);
    }

    @PatchMapping("/referencias/{idReferencia}/cancelar")
    public ReferenciaDTO cancelarReferencia(
        @PathVariable Integer idReferencia,
        @RequestBody CancelarReferenciaRequest request
    ) {
        return pagosService.cancelarReferencia(idReferencia, request);
    }

    @GetMapping("/referencias/{idReferencia}/recibo")
    public ReciboDTO recibo(@PathVariable Integer idReferencia) {
        return pagosService.recibo(idReferencia);
    }

    // ------------------------------------------------------------------ conciliación

    @PostMapping("/conciliacion/csv")
    public LoteDTO conciliarCsv(@RequestBody ConciliacionCsvRequest request) {
        return conciliacionService.conciliarCsv(request);
    }

    @PostMapping("/conciliacion/manual")
    public LoteDTO registrarPagoManual(@RequestBody PagoManualRequest request) {
        return conciliacionService.registrarPagoManual(request);
    }

    @GetMapping("/conciliacion/lotes")
    public List<LoteDTO> listarLotes() {
        return conciliacionService.listarLotes();
    }

    @GetMapping("/conciliacion/lotes/{idLote}")
    public LoteDTO obtenerLote(@PathVariable Integer idLote) {
        return conciliacionService.obtenerLote(idLote);
    }

    /** Validación "de ventanilla" de una línea de captura, sin registrar nada. */
    @PostMapping("/conciliacion/validar")
    public ValidacionLineaDTO validarLinea(@RequestBody ValidarLineaRequest request) {
        return conciliacionService.validar(request);
    }

    // ------------------------------------------------------------------ correcciones de captura

    @GetMapping("/conciliacion/revision")
    public List<MovimientoDTO> pendientesDeRevision() {
        return conciliacionService.pendientesDeRevision();
    }

    @GetMapping("/conciliacion/movimientos/{idMovimiento}/sugerencias")
    public List<SugerenciaDTO> sugerencias(@PathVariable Integer idMovimiento) {
        return conciliacionService.sugerencias(idMovimiento);
    }

    @PostMapping("/conciliacion/movimientos/{idMovimiento}/corregir")
    public MovimientoDTO corregirMovimiento(
        @PathVariable Integer idMovimiento,
        @RequestBody CorregirMovimientoRequest request
    ) {
        return conciliacionService.corregir(idMovimiento, request);
    }

    @PostMapping("/conciliacion/movimientos/{idMovimiento}/descartar")
    public MovimientoDTO descartarMovimiento(
        @PathVariable Integer idMovimiento,
        @RequestBody DescartarMovimientoRequest request
    ) {
        return conciliacionService.descartar(idMovimiento, request);
    }

    // ------------------------------------------------------------------ resumen

    @GetMapping("/resumen")
    public ResumenPagosDTO resumen() {
        return pagosService.resumen();
    }
}
