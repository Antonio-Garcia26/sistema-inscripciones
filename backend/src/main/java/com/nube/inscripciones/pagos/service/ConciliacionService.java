package com.nube.inscripciones.pagos.service;

import com.nube.inscripciones.pagos.dto.ConciliacionCsvRequest;
import com.nube.inscripciones.pagos.dto.LoteDTO;
import com.nube.inscripciones.pagos.dto.PagoManualRequest;
import com.nube.inscripciones.pagos.entity.*;
import com.nube.inscripciones.pagos.repository.AdeudoRepository;
import com.nube.inscripciones.pagos.repository.LoteConciliacionRepository;
import com.nube.inscripciones.pagos.repository.ReferenciaPagoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Cruza los movimientos que reporta el banco contra las referencias emitidas.
 *
 * Un movimiento se concilia cuando la línea de captura existe, no está cancelada ni conciliada,
 * el pago se hizo dentro de la vigencia y el monto coincide exactamente. Al conciliar:
 * la referencia pasa a CONCILIADO con folio de recibo y el adeudo queda {@code pagado = TRUE},
 * lo que desbloquea la reinscripción (trigger del Equipo 6).
 */
@Service
@RequiredArgsConstructor
public class ConciliacionService {

    private final LoteConciliacionRepository loteRepository;
    private final ReferenciaPagoRepository referenciaRepository;
    private final AdeudoRepository adeudoRepository;
    private final PagosReloj reloj;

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
        if (req.monto() == null || req.monto().signum() <= 0 || req.monto().scale() > 2) {
            throw PagosException.invalido("El monto debe ser mayor a 0 y tener máximo 2 decimales.");
        }
        var renglon = new CsvBancoParser.Renglon(1, LineaCaptura.normalizar(req.lineaCaptura()),
            req.monto().setScale(2), req.fechaPago(), null);
        return procesar(LoteConciliacion.ORIGEN_MANUAL, null, req.usuario(), List.of(renglon));
    }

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

        int conciliados = 0;
        for (CsvBancoParser.Renglon renglon : renglones) {
            MovimientoBancario mov = conciliar(renglon, ahora);
            mov.setLote(lote);
            lote.getMovimientos().add(mov);
            if (mov.getResultado() == ResultadoConciliacion.CONCILIADO) {
                conciliados++;
            }
            // Se escribe cada renglón para que el siguiente vea el estado actualizado (duplicados en el mismo archivo).
            referenciaRepository.flush();
        }
        lote.setTotal(renglones.size());
        lote.setConciliados(conciliados);
        lote.setRechazados(renglones.size() - conciliados);
        return PagosMapper.lote(loteRepository.save(lote), true);
    }

    private MovimientoBancario conciliar(CsvBancoParser.Renglon renglon, LocalDateTime ahora) {
        String linea = renglon.lineaCaptura() == null ? "" : renglon.lineaCaptura();
        MovimientoBancario mov = MovimientoBancario.builder()
            .renglon(renglon.numero())
            .lineaCaptura(linea.length() > 40 ? linea.substring(0, 40) : linea)
            .monto(renglon.monto())
            .fechaPago(renglon.fechaPago() == null ? ahora : renglon.fechaPago())
            .build();

        if (renglon.error() != null) {
            return rechazar(mov, ResultadoConciliacion.FORMATO_INVALIDO, renglon.error());
        }
        if (!LineaCaptura.formatoValido(linea)) {
            return rechazar(mov, ResultadoConciliacion.FORMATO_INVALIDO, "La referencia debe tener 20 dígitos.");
        }
        if (!LineaCaptura.digitoValido(linea)) {
            return rechazar(mov, ResultadoConciliacion.SIN_REFERENCIA, "Dígito verificador incorrecto.");
        }
        if (mov.getFechaPago().isAfter(ahora.plusMinutes(5))) {
            return rechazar(mov, ResultadoConciliacion.FORMATO_INVALIDO, "La fecha de pago está en el futuro.");
        }

        ReferenciaPago ref = referenciaRepository.findByLineaCapturaParaActualizar(linea).orElse(null);
        if (ref == null) {
            return rechazar(mov, ResultadoConciliacion.SIN_REFERENCIA, "La referencia no fue emitida por el sistema.");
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
        ref.setFechaPago(mov.getFechaPago());
        ref.setFechaConciliacion(ahora);
        ref.setFolioRecibo(folio);

        adeudo.setPagado(true);
        adeudo.setFechaLiquidacion(mov.getFechaPago());

        mov.setResultado(ResultadoConciliacion.CONCILIADO);
        mov.setDetalle("Recibo " + ref.getFolioRecibo());
        return mov;
    }

    private static MovimientoBancario rechazar(MovimientoBancario mov, ResultadoConciliacion resultado, String detalle) {
        mov.setResultado(resultado);
        mov.setDetalle(recortar(detalle, 200));
        if (mov.getMonto() == null) {
            mov.setMonto(BigDecimal.ZERO.setScale(2));
        }
        return mov;
    }

    private static String recortar(String valor, int max) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        String limpio = valor.trim();
        return limpio.length() > max ? limpio.substring(0, max) : limpio;
    }
}
