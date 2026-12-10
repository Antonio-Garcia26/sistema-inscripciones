package com.nube.inscripciones.pagos.service;

import com.nube.inscripciones.pagos.dto.*;
import com.nube.inscripciones.pagos.entity.*;
import com.nube.inscripciones.pagos.repository.AdeudoRepository;
import com.nube.inscripciones.pagos.repository.LoteConciliacionRepository;
import com.nube.inscripciones.pagos.repository.MovimientoBancarioRepository;
import com.nube.inscripciones.pagos.repository.ReferenciaPagoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Cruza los movimientos que reporta el banco contra las referencias emitidas, como lo hace un
 * convenio de cobranza bancario:
 *
 * <ol>
 *   <li><b>Validación de ventanilla</b> (solo con la línea de captura): formato, dígitos verificadores
 *       Módulo 97, fecha límite e importe condensados.</li>
 *   <li><b>Validación contra la base</b>: que la referencia exista, su estatus, vigencia y monto exacto.</li>
 *   <li><b>Rastreo</b>: aunque se rechace, se guarda a qué alumno y adeudo apunta la línea y el folio del banco.</li>
 *   <li><b>Corrección</b>: lo rechazado queda en una bandeja donde Finanzas lo aplica a la referencia
 *       correcta o lo descarta, siempre con motivo, usuario y fecha.</li>
 * </ol>
 *
 * Al conciliar: la referencia pasa a CONCILIADO con folio de recibo y el adeudo queda
 * {@code pagado = TRUE}, lo que desbloquea la reinscripción (trigger del Equipo 6).
 */
@Service
@RequiredArgsConstructor
public class ConciliacionService {

    private static final int MAX_SUGERENCIAS = 10;

    private final LoteConciliacionRepository loteRepository;
    private final MovimientoBancarioRepository movimientoRepository;
    private final ReferenciaPagoRepository referenciaRepository;
    private final AdeudoRepository adeudoRepository;
    private final PagosReloj reloj;

    // ------------------------------------------------------------------ carga de movimientos

    @Transactional
    public LoteDTO conciliarCsv(ConciliacionCsvRequest req) {
        if (req == null) {
            throw PagosException.invalido("Falta el contenido del archivo.");
        }
        List<CsvBancoParser.Renglon> renglones = CsvBancoParser.leer(req.contenido());
        String nombre = recortar(req.nombreArchivo(), 150);
        return procesar(LoteConciliacion.ORIGEN_CSV, nombre == null ? "archivo.csv" : nombre, req.usuario(), renglones);
    }

    @Transactional
    public LoteDTO registrarPagoManual(PagoManualRequest req) {
        if (req == null || req.lineaCaptura() == null || req.lineaCaptura().isBlank()) {
            throw PagosException.invalido("Indica la línea de captura.");
        }
        validarMonto(req.monto());
        var renglon = new CsvBancoParser.Renglon(1, LineaCaptura.normalizar(req.lineaCaptura()),
            req.monto().setScale(2), req.fechaPago(), CsvBancoParser.folio(req.folioBancario()), null);
        return procesar(LoteConciliacion.ORIGEN_MANUAL, null, req.usuario(), List.of(renglon));
    }

    // ------------------------------------------------------------------ validación de ventanilla

    /** Valida una línea de captura sin registrar nada (lo que haría el cajero antes de cobrar). */
    @Transactional(readOnly = true)
    public ValidacionLineaDTO validar(ValidarLineaRequest req) {
        String linea = LineaCaptura.normalizar(req == null ? null : req.lineaCaptura());
        BigDecimal monto = req == null ? null : req.monto();
        LocalDateTime fechaPago = req == null || req.fechaPago() == null ? reloj.ahora() : req.fechaPago();
        List<String> obs = new ArrayList<>();

        boolean formato = LineaCaptura.formatoValido(linea);
        boolean digitos = LineaCaptura.digitosValidos(linea);
        Optional<LineaCaptura.Datos> datos = LineaCaptura.leer(linea);
        Boolean importeOk = null;
        Boolean vigente = null;
        ReferenciaDTO referencia = null;

        if (!formato) {
            obs.add("La línea de captura debe tener " + LineaCaptura.LONGITUD + " dígitos (tiene " + linea.length() + ").");
        } else if (!digitos) {
            obs.add("Los dígitos verificadores no cuadran: hay un error de captura.");
        }
        if (datos.isPresent()) {
            LineaCaptura.Datos d = datos.get();
            vigente = LineaCaptura.vigenteAl(d, fechaPago.toLocalDate());
            if (!vigente) {
                obs.add("La referencia venció el " + d.fechaLimite() + ".");
            }
            if (monto != null && monto.signum() > 0 && monto.scale() <= 2) {
                importeOk = LineaCaptura.importeCorresponde(d, monto);
                if (!importeOk) {
                    obs.add("El importe $" + monto.setScale(2) + " no corresponde a esta referencia.");
                }
            }
        }
        if (digitos) {
            Optional<ReferenciaPago> ref = referenciaRepository.findByLineaCaptura(linea);
            if (ref.isEmpty()) {
                obs.add("La referencia no fue emitida por el sistema.");
            } else {
                referencia = PagosMapper.referencia(ref.get());
                switch (ref.get().getEstatus()) {
                    case CONCILIADO -> obs.add("La referencia ya está pagada (folio " + ref.get().getFolioRecibo() + ").");
                    case CANCELADO -> obs.add("La referencia está cancelada.");
                    default -> {
                        if (monto != null && ref.get().getMonto().compareTo(monto) != 0) {
                            obs.add("El monto a pagar es $" + ref.get().getMonto() + ".");
                        }
                    }
                }
            }
        }
        boolean aceptable = obs.isEmpty() && digitos && referencia != null && Boolean.TRUE.equals(vigente)
            && Boolean.TRUE.equals(importeOk);
        if (aceptable) {
            obs.add("Referencia válida: se puede registrar el pago.");
        }
        LineaCaptura.Datos d = datos.orElse(null);
        return new ValidacionLineaDTO(
            linea, formato, digitos,
            d == null ? null : d.numeroControl(),
            d == null ? null : d.idAdeudo(),
            d == null ? null : d.consecutivo(),
            d == null ? null : d.fechaLimite(),
            importeOk, vigente, referencia, aceptable, obs
        );
    }

    // ------------------------------------------------------------------ consultas

    @Transactional(readOnly = true)
    public List<LoteDTO> listarLotes() {
        return loteRepository.findAllByOrderByFechaCargaDesc().stream()
            .map(l -> PagosMapper.lote(l, false))
            .toList();
    }

    @Transactional(readOnly = true)
    public LoteDTO obtenerLote(Integer idLote) {
        return loteRepository.findById(idLote)
            .map(l -> PagosMapper.lote(l, true))
            .orElseThrow(() -> PagosException.noEncontrado("No existe el lote " + idLote + "."));
    }

    // ------------------------------------------------------------------ bandeja de correcciones

    @Transactional(readOnly = true)
    public List<MovimientoDTO> pendientesDeRevision() {
        return movimientoRepository.findByRevision(EstatusRevision.PENDIENTE).stream()
            .map(PagosMapper::movimiento)
            .toList();
    }

    /**
     * Sugiere a qué referencia pertenece un pago mal capturado. Solo se proponen referencias por cobrar
     * (PENDIENTE o VENCIDO) con el mismo monto, ordenadas por qué tanto se parecen.
     */
    @Transactional
    public List<SugerenciaDTO> sugerencias(Integer idMovimiento) {
        referenciaRepository.vencerPendientes(reloj.ahora());
        MovimientoBancario mov = buscarMovimiento(idMovimiento);
        if (mov.getMonto() == null || mov.getMonto().signum() <= 0) {
            return List.of();
        }
        String linea = mov.getLineaCaptura();
        List<SugerenciaDTO> sugerencias = new ArrayList<>();
        for (ReferenciaPago r : referenciaRepository.findCandidatasPorMonto(mov.getMonto())) {
            if (Boolean.TRUE.equals(r.getAdeudo().getPagado())) {
                continue;
            }
            int puntaje = 0;
            String porque = null;
            String candidata = r.getLineaCaptura();
            int diferencias = diferencias(linea, candidata);
            if (linea.equals(candidata)) {
                puntaje = 100;
                porque = "Misma línea de captura";
            } else if (esTransposicion(linea, candidata)) {
                puntaje = 95;
                porque = "Dos dígitos contiguos intercambiados";
            } else if (diferencias == 1) {
                puntaje = 95;
                porque = "Difiere en un solo dígito";
            } else if (Objects.equals(mov.getIdAdeudoDetectado(), r.getAdeudo().getIdAdeudo())
                && Objects.equals(mov.getNumeroControlDetectado(), r.getNumeroControl())) {
                puntaje = 90;
                porque = "Mismo alumno y mismo adeudo";
            } else if (diferencias == 2) {
                puntaje = 75;
                porque = "Difiere en dos dígitos";
            } else if (Objects.equals(mov.getIdAdeudoDetectado(), r.getAdeudo().getIdAdeudo())) {
                puntaje = 70;
                porque = "Mismo adeudo";
            } else if (Objects.equals(mov.getNumeroControlDetectado(), r.getNumeroControl())) {
                puntaje = 60;
                porque = "Mismo alumno, mismo monto";
            }
            if (puntaje > 0) {
                sugerencias.add(new SugerenciaDTO(PagosMapper.referencia(r), puntaje, porque));
            }
        }
        return sugerencias.stream()
            .sorted(Comparator.comparingInt(SugerenciaDTO::puntaje).reversed())
            .limit(MAX_SUGERENCIAS)
            .toList();
    }

    /**
     * Corrección de captura: aplica un movimiento rechazado a la referencia correcta. Es una decisión
     * manual de Finanzas, por eso exige motivo y queda registrado quién y cuándo. El monto no se
     * puede corregir: debe coincidir exactamente con la referencia.
     */
    @Transactional
    public MovimientoDTO corregir(Integer idMovimiento, CorregirMovimientoRequest req) {
        if (req == null || req.idReferencia() == null) {
            throw PagosException.invalido("Indica la referencia a la que se aplica el pago.");
        }
        String motivo = obligatorio(req.motivo(), "motivo", 200);
        LocalDateTime ahora = reloj.ahora();
        referenciaRepository.vencerPendientes(ahora);

        MovimientoBancario mov = movimientoRepository.findByIdParaActualizar(idMovimiento)
            .orElseThrow(() -> PagosException.noEncontrado("No existe el movimiento " + idMovimiento + "."));
        if (mov.getRevision() != EstatusRevision.PENDIENTE) {
            throw PagosException.conflicto("El movimiento no está pendiente de revisión.");
        }
        if (mov.getMonto() == null || mov.getMonto().signum() <= 0) {
            throw PagosException.conflicto("El movimiento no tiene un monto válido; no se puede aplicar.");
        }
        ReferenciaPago ref = referenciaRepository.findConAdeudoParaActualizar(req.idReferencia())
            .orElseThrow(() -> PagosException.noEncontrado("No existe la referencia " + req.idReferencia() + "."));
        if (ref.getEstatus() != EstatusReferencia.PENDIENTE && ref.getEstatus() != EstatusReferencia.VENCIDO) {
            throw PagosException.conflicto("Solo se puede aplicar a una referencia pendiente o vencida (actual: " + ref.getEstatus() + ").");
        }
        if (mov.getMonto().compareTo(ref.getMonto()) != 0) {
            throw PagosException.conflicto("El monto pagado ($" + mov.getMonto() + ") no coincide con la referencia ($"
                + ref.getMonto() + "). Procede una devolución o un ajuste del adeudo.");
        }
        if (mov.getFechaPago().toLocalDate().isBefore(ref.getFechaEmision().toLocalDate())) {
            throw PagosException.conflicto("El pago es anterior a la emisión de esa referencia.");
        }
        Adeudo adeudo = adeudoRepository.findByIdParaActualizar(ref.getAdeudo().getIdAdeudo())
            .orElseThrow(() -> PagosException.noEncontrado("El adeudo de la referencia ya no existe."));
        if (Boolean.TRUE.equals(adeudo.getPagado())) {
            throw PagosException.conflicto("El adeudo ya está liquidado.");
        }

        String folio = aplicarPago(ref, adeudo, mov.getFechaPago(), ahora);
        mov.setReferencia(ref);
        mov.setRevision(EstatusRevision.CORREGIDO);
        mov.setMotivoRevision(motivo);
        mov.setRevisadoPor(recortar(req.usuario(), 60));
        mov.setFechaRevision(ahora);
        mov.setDetalle(recortar(mov.getDetalle() + " · Corregido manualmente: recibo " + folio, 200));
        return PagosMapper.movimiento(mov);
    }

    @Transactional
    public MovimientoDTO descartar(Integer idMovimiento, DescartarMovimientoRequest req) {
        String motivo = obligatorio(req == null ? null : req.motivo(), "motivo", 200);
        MovimientoBancario mov = movimientoRepository.findByIdParaActualizar(idMovimiento)
            .orElseThrow(() -> PagosException.noEncontrado("No existe el movimiento " + idMovimiento + "."));
        if (mov.getRevision() != EstatusRevision.PENDIENTE) {
            throw PagosException.conflicto("El movimiento no está pendiente de revisión.");
        }
        mov.setRevision(EstatusRevision.DESCARTADO);
        mov.setMotivoRevision(motivo);
        mov.setRevisadoPor(recortar(req.usuario(), 60));
        mov.setFechaRevision(reloj.ahora());
        return PagosMapper.movimiento(mov);
    }

    // ------------------------------------------------------------------ proceso

    private LoteDTO procesar(String origen, String nombreArchivo, String usuario, List<CsvBancoParser.Renglon> renglones) {
        LocalDateTime ahora = reloj.ahora();
        referenciaRepository.vencerPendientes(ahora);

        LoteConciliacion lote = LoteConciliacion.builder()
            .origen(origen)
            .nombreArchivo(nombreArchivo)
            .usuario(recortar(usuario, 60))
            .fechaCarga(ahora)
            .total(0)
            .conciliados(0)
            .rechazados(0)
            .build();

        Set<String> foliosDelLote = new HashSet<>();
        int conciliados = 0;
        for (CsvBancoParser.Renglon renglon : renglones) {
            MovimientoBancario mov = conciliar(renglon, ahora, foliosDelLote);
            mov.setLote(lote);
            lote.getMovimientos().add(mov);
            if (mov.getResultado() == ResultadoConciliacion.CONCILIADO) {
                conciliados++;
            } else {
                mov.setRevision(EstatusRevision.PENDIENTE);
            }
            if (mov.getFolioBancario() != null) {
                foliosDelLote.add(mov.getFolioBancario());
            }
            // Se escribe cada renglón para que el siguiente vea el estado actualizado (duplicados en el mismo archivo).
            referenciaRepository.flush();
        }
        lote.setTotal(renglones.size());
        lote.setConciliados(conciliados);
        lote.setRechazados(renglones.size() - conciliados);
        return PagosMapper.lote(loteRepository.save(lote), true);
    }

    private MovimientoBancario conciliar(CsvBancoParser.Renglon renglon, LocalDateTime ahora, Set<String> foliosDelLote) {
        String linea = renglon.lineaCaptura() == null ? "" : renglon.lineaCaptura();
        MovimientoBancario mov = MovimientoBancario.builder()
            .renglon(renglon.numero())
            .lineaCaptura(linea.length() > 40 ? linea.substring(0, 40) : linea)
            .monto(renglon.monto())
            .fechaPago(renglon.fechaPago() == null ? ahora : renglon.fechaPago())
            .folioBancario(renglon.folioBancario())
            .build();

        // Rastreo: aunque después se rechace, se guarda a quién apunta la línea.
        Optional<LineaCaptura.Datos> datos = LineaCaptura.leer(linea);
        datos.ifPresent(d -> {
            mov.setNumeroControlDetectado(d.numeroControl());
            mov.setIdAdeudoDetectado(d.idAdeudo());
        });

        if (renglon.error() != null) {
            return rechazar(mov, ResultadoConciliacion.FORMATO_INVALIDO, renglon.error());
        }
        if (!LineaCaptura.formatoValido(linea)) {
            return rechazar(mov, ResultadoConciliacion.FORMATO_INVALIDO,
                "La referencia debe tener " + LineaCaptura.LONGITUD + " dígitos (tiene " + linea.length() + ").");
        }
        if (!LineaCaptura.digitosValidos(linea)) {
            return rechazar(mov, ResultadoConciliacion.SIN_REFERENCIA,
                "Dígitos verificadores incorrectos: error de captura" + rastreo(mov) + ".");
        }
        if (mov.getFolioBancario() != null) {
            if (foliosDelLote.contains(mov.getFolioBancario())) {
                return rechazar(mov, ResultadoConciliacion.DUPLICADO,
                    "El folio bancario " + mov.getFolioBancario() + " se repite en este mismo archivo.");
            }
            Optional<MovimientoBancario> previo = movimientoRepository.findFirstByFolioBancarioOrderByIdMovimientoAsc(mov.getFolioBancario());
            if (previo.isPresent()) {
                return rechazar(mov, ResultadoConciliacion.DUPLICADO, "El folio bancario " + mov.getFolioBancario()
                    + " ya se cargó en el lote " + previo.get().getLote().getIdLote() + ".");
            }
        }
        if (mov.getFechaPago().isAfter(ahora.plusMinutes(5))) {
            return rechazar(mov, ResultadoConciliacion.FORMATO_INVALIDO, "La fecha de pago está en el futuro.");
        }

        // Validación de ventanilla: con la sola línea de captura, como lo hace el banco.
        LineaCaptura.Datos d = datos.orElseThrow();
        if (!LineaCaptura.vigenteAl(d, mov.getFechaPago().toLocalDate())) {
            return rechazar(mov, ResultadoConciliacion.REFERENCIA_VENCIDA,
                "Pagada después de la fecha límite de la referencia (" + d.fechaLimite() + ").");
        }
        if (!LineaCaptura.importeCorresponde(d, mov.getMonto())) {
            return rechazar(mov, ResultadoConciliacion.MONTO_DIFERENTE,
                "El importe $" + mov.getMonto() + " no corresponde al importe de la referencia.");
        }

        // Validación contra la base de datos.
        ReferenciaPago ref = referenciaRepository.findByLineaCapturaParaActualizar(linea).orElse(null);
        if (ref == null) {
            return rechazar(mov, ResultadoConciliacion.SIN_REFERENCIA,
                "La referencia no fue emitida por el sistema" + rastreo(mov) + ".");
        }
        mov.setReferencia(ref);

        switch (ref.getEstatus()) {
            case CONCILIADO -> {
                return rechazar(mov, ResultadoConciliacion.DUPLICADO,
                    "La referencia ya fue conciliada (folio " + ref.getFolioRecibo() + ").");
            }
            case CANCELADO -> {
                return rechazar(mov, ResultadoConciliacion.REFERENCIA_CANCELADA, "La referencia fue cancelada.");
            }
            default -> {
                // PENDIENTE o VENCIDO: se decide por la fecha en que el alumno pagó.
            }
        }
        // Se compara por día: muchos reportes bancarios solo traen la fecha, sin hora.
        if (mov.getFechaPago().toLocalDate().isBefore(ref.getFechaEmision().toLocalDate())) {
            return rechazar(mov, ResultadoConciliacion.FORMATO_INVALIDO, "La fecha de pago es anterior a la emisión de la referencia.");
        }
        if (mov.getFechaPago().isAfter(ref.getFechaVencimiento())) {
            return rechazar(mov, ResultadoConciliacion.REFERENCIA_VENCIDA,
                "Pagada después del vencimiento (" + ref.getFechaVencimiento() + ").");
        }
        if (mov.getMonto().compareTo(ref.getMonto()) != 0) {
            return rechazar(mov, ResultadoConciliacion.MONTO_DIFERENTE,
                "Se esperaba $" + ref.getMonto() + " y se recibió $" + mov.getMonto() + ".");
        }

        Adeudo adeudo = adeudoRepository.findByIdParaActualizar(ref.getAdeudo().getIdAdeudo())
            .orElseThrow(() -> PagosException.noEncontrado("El adeudo de la referencia ya no existe."));
        if (Boolean.TRUE.equals(adeudo.getPagado())) {
            return rechazar(mov, ResultadoConciliacion.DUPLICADO, "El adeudo ya estaba liquidado.");
        }

        String folio = aplicarPago(ref, adeudo, mov.getFechaPago(), ahora);
        mov.setResultado(ResultadoConciliacion.CONCILIADO);
        mov.setDetalle("Recibo " + folio);
        return mov;
    }

    /** Concilia la referencia, libera el adeudo y devuelve el folio del recibo. */
    private String aplicarPago(ReferenciaPago ref, Adeudo adeudo, LocalDateTime fechaPago, LocalDateTime ahora) {
        // Si después se emitió otra referencia para el mismo adeudo, ya no debe poder pagarse.
        referenciaRepository.findByAdeudoIdAdeudoAndEstatus(adeudo.getIdAdeudo(), EstatusReferencia.PENDIENTE)
            .filter(otra -> !otra.getIdReferencia().equals(ref.getIdReferencia()))
            .ifPresent(otra -> {
                otra.setEstatus(EstatusReferencia.CANCELADO);
                otra.setMotivoCancelacion("El adeudo se liquidó con la referencia " + ref.getLineaCaptura() + ".");
            });

        // El folio se obtiene ANTES de cambiar el estatus: la consulta nativa provoca un flush y la BD
        // exige que toda referencia CONCILIADO ya tenga folio (chk_ref_conciliado).
        String folio = String.format("REC-%d-%06d", ahora.getYear(), referenciaRepository.siguienteFolio());
        ref.setEstatus(EstatusReferencia.CONCILIADO);
        ref.setFechaPago(fechaPago);
        ref.setFechaConciliacion(ahora);
        ref.setFolioRecibo(folio);

        adeudo.setPagado(true);
        adeudo.setFechaLiquidacion(fechaPago);
        return folio;
    }

    // ------------------------------------------------------------------ utilidades

    private MovimientoBancario buscarMovimiento(Integer idMovimiento) {
        return movimientoRepository.findById(idMovimiento)
            .orElseThrow(() -> PagosException.noEncontrado("No existe el movimiento " + idMovimiento + "."));
    }

    private static String rastreo(MovimientoBancario mov) {
        if (mov.getNumeroControlDetectado() == null) {
            return "";
        }
        return "; apunta al alumno " + mov.getNumeroControlDetectado() + ", adeudo " + mov.getIdAdeudoDetectado();
    }

    /** Posiciones distintas entre dos cadenas de igual longitud (distancia de Hamming). */
    static int diferencias(String a, String b) {
        if (a == null || b == null || a.length() != b.length()) {
            return Integer.MAX_VALUE;
        }
        int n = 0;
        for (int i = 0; i < a.length(); i++) {
            if (a.charAt(i) != b.charAt(i)) {
                n++;
            }
        }
        return n;
    }

    /** ¿b es a con dos dígitos contiguos intercambiados? (error típico de captura). */
    static boolean esTransposicion(String a, String b) {
        if (diferencias(a, b) != 2) {
            return false;
        }
        for (int i = 0; i + 1 < a.length(); i++) {
            if (a.charAt(i) != b.charAt(i)) {
                return a.charAt(i) == b.charAt(i + 1) && a.charAt(i + 1) == b.charAt(i)
                    && a.substring(i + 2).equals(b.substring(i + 2));
            }
        }
        return false;
    }

    private static void validarMonto(BigDecimal monto) {
        if (monto == null || monto.signum() <= 0 || monto.scale() > 2) {
            throw PagosException.invalido("El monto debe ser mayor a 0 y tener máximo 2 decimales.");
        }
    }

    private static MovimientoBancario rechazar(MovimientoBancario mov, ResultadoConciliacion resultado, String detalle) {
        mov.setResultado(resultado);
        mov.setDetalle(recortar(detalle, 200));
        if (mov.getMonto() == null) {
            mov.setMonto(BigDecimal.ZERO.setScale(2));
        }
        return mov;
    }

    private static String obligatorio(String valor, String campo, int max) {
        if (valor == null || valor.isBlank()) {
            throw PagosException.invalido("El campo '" + campo + "' es obligatorio.");
        }
        return recortar(valor, max);
    }

    private static String recortar(String valor, int max) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        String limpio = valor.trim();
        return limpio.length() > max ? limpio.substring(0, max) : limpio;
    }
}
