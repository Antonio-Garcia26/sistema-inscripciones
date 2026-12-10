package com.nube.inscripciones.pagos.service;

import com.nube.inscripciones.academico.entity.Alumno;
import com.nube.inscripciones.academico.repository.AlumnoRepository;
import com.nube.inscripciones.pagos.dto.*;
import com.nube.inscripciones.pagos.entity.Adeudo;
import com.nube.inscripciones.pagos.entity.EstatusReferencia;
import com.nube.inscripciones.pagos.entity.ReferenciaPago;
import com.nube.inscripciones.pagos.repository.AdeudoRepository;
import com.nube.inscripciones.pagos.repository.ReferenciaPagoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Adeudos, emisión de referencias, recibos y resumen del módulo de Pagos. */
@Service
@RequiredArgsConstructor
public class PagosService {

    public static final String AREA_FINANZAS = "RECURSOS_FINANCIEROS";

    private final AdeudoRepository adeudoRepository;
    private final ReferenciaPagoRepository referenciaRepository;
    private final AlumnoRepository alumnoRepository;
    private final PagosReloj reloj;

    /** Días que permanece vigente una referencia. Valor por defecto si no se define la propiedad. */
    @Value("${app.pagos.vigencia-dias:7}")
    private int vigenciaDias;

    // ------------------------------------------------------------------ consultas del alumno

    @Transactional
    public EstadoCuentaDTO estadoCuenta(String numeroControl) {
        vencerReferencias(); // antes de cargar entidades: limpia el contexto de persistencia
        Alumno alumno = buscarAlumno(numeroControl);

        List<Adeudo> adeudos = adeudoRepository.findByNumeroControlOrderByPagadoAscFechaRegistroDesc(alumno.getNumeroControl());
        List<ReferenciaPago> referencias = referenciaRepository.findByAlumno(alumno.getNumeroControl());
        Map<Integer, ReferenciaPago> vigentes = referencias.stream()
            .filter(r -> r.getEstatus() == EstatusReferencia.PENDIENTE)
            .collect(Collectors.toMap(r -> r.getAdeudo().getIdAdeudo(), Function.identity(), (a, b) -> a));

        List<AdeudoDTO> pendientes = new ArrayList<>();
        List<AdeudoDTO> liquidados = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        for (Adeudo a : adeudos) {
            if (Boolean.TRUE.equals(a.getPagado())) {
                liquidados.add(PagosMapper.adeudo(a, null));
            } else {
                pendientes.add(PagosMapper.adeudo(a, vigentes.get(a.getIdAdeudo())));
                total = total.add(a.getMonto());
            }
        }
        return new EstadoCuentaDTO(
            PagosMapper.alumno(alumno),
            pendientes,
            liquidados,
            total,
            PagosMapper.centavos(total),
            referencias.stream().map(PagosMapper::referencia).toList()
        );
    }

    @Transactional(readOnly = true)
    public TieneAdeudosDTO tieneAdeudos(String numeroControl) {
        String nc = buscarAlumno(numeroControl).getNumeroControl();
        List<Adeudo> pendientes = adeudoRepository.findByNumeroControlAndPagadoFalse(nc);
        BigDecimal monto = pendientes.stream().map(Adeudo::getMonto).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new TieneAdeudosDTO(nc, !pendientes.isEmpty(), pendientes.size(), monto);
    }

    // ------------------------------------------------------------------ adeudos (Finanzas)

    @Transactional(readOnly = true)
    public List<AdeudoDTO> listarAdeudos(String numeroControl, Boolean pagado) {
        List<Adeudo> adeudos = numeroControl == null || numeroControl.isBlank()
            ? adeudoRepository.findAll()
            : adeudoRepository.findByNumeroControlOrderByPagadoAscFechaRegistroDesc(numeroControl.trim());
        return adeudos.stream()
            .filter(a -> pagado == null || pagado.equals(a.getPagado()))
            .sorted(Comparator.comparing(Adeudo::getIdAdeudo).reversed())
            .map(a -> PagosMapper.adeudo(a, null))
            .toList();
    }

    @Transactional
    public AdeudoDTO crearAdeudo(CrearAdeudoRequest req) {
        if (req == null) {
            throw PagosException.invalido("Faltan los datos del adeudo.");
        }
        Alumno alumno = buscarAlumno(req.numeroControl());
        String concepto = texto(req.concepto(), "concepto", 150);
        String area = req.areaOrigen() == null || req.areaOrigen().isBlank()
            ? AREA_FINANZAS
            : texto(req.areaOrigen(), "areaOrigen", 30).toUpperCase(Locale.ROOT);
        BigDecimal monto = req.monto();
        if (monto == null || monto.signum() <= 0 || monto.scale() > 2 || monto.compareTo(new BigDecimal("99999999.99")) > 0) {
            throw PagosException.invalido("El monto debe ser mayor a 0 y tener máximo 2 decimales.");
        }
        Adeudo adeudo = adeudoRepository.saveAndFlush(Adeudo.builder()
            .numeroControl(alumno.getNumeroControl())
            .areaOrigen(area)
            .concepto(concepto)
            .monto(monto.setScale(2))
            .pagado(false)
            .fechaRegistro(reloj.ahora())
            .build());
        return PagosMapper.adeudo(adeudo, null);
    }

    // ------------------------------------------------------------------ referencias

    /**
     * Emite la referencia de pago de un adeudo. Si ya existe una vigente para ese adeudo la
     * devuelve tal cual (idempotente, como lo pide el contrato del Equipo 4).
     */
    @Transactional
    public ReferenciaDTO emitirReferencia(EmitirReferenciaRequest req) {
        if (req == null || req.idAdeudo() == null) {
            throw PagosException.invalido("Indica el idAdeudo.");
        }
        String nc = buscarAlumno(req.numeroControl()).getNumeroControl();
        Adeudo adeudo = adeudoRepository.findByIdParaActualizar(req.idAdeudo())
            .orElseThrow(() -> PagosException.noEncontrado("No existe el adeudo " + req.idAdeudo() + "."));
        if (!adeudo.getNumeroControl().equals(nc)) {
            throw PagosException.noEncontrado("El adeudo " + req.idAdeudo() + " no pertenece al alumno " + nc + ".");
        }
        if (Boolean.TRUE.equals(adeudo.getPagado())) {
            throw PagosException.conflicto("El adeudo ya está liquidado.");
        }
        if (adeudo.getMonto() == null || adeudo.getMonto().signum() <= 0) {
            throw PagosException.conflicto("El adeudo no tiene un monto a pagar.");
        }

        LocalDateTime ahora = reloj.ahora();
        Optional<ReferenciaPago> pendiente =
            referenciaRepository.findByAdeudoIdAdeudoAndEstatus(adeudo.getIdAdeudo(), EstatusReferencia.PENDIENTE);
        if (pendiente.isPresent()) {
            ReferenciaPago r = pendiente.get();
            if (!r.estaVencida(ahora) && r.getMonto().compareTo(adeudo.getMonto()) == 0) {
                return PagosMapper.referencia(r);
            }
            // Vencida o el monto del adeudo cambió: se invalida y se emite una nueva.
            if (r.estaVencida(ahora)) {
                r.setEstatus(EstatusReferencia.VENCIDO);
            } else {
                r.setEstatus(EstatusReferencia.CANCELADO);
                r.setMotivoCancelacion("El monto del adeudo cambió; se emitió una nueva referencia.");
            }
            referenciaRepository.saveAndFlush(r);
        }

        int consecutivo = (int) referenciaRepository.countByAdeudoIdAdeudo(adeudo.getIdAdeudo()) + 1;
        if (consecutivo > LineaCaptura.MAX_CONSECUTIVO) {
            throw PagosException.conflicto("Se alcanzó el máximo de referencias para este adeudo. Contacta a Finanzas.");
        }
        // Como en los convenios bancarios, la referencia vale hasta el final del día límite.
        LocalDate fechaLimite = ahora.toLocalDate().plusDays(vigenciaDias);
        ReferenciaPago nueva = referenciaRepository.save(ReferenciaPago.builder()
            .adeudo(adeudo)
            .numeroControl(nc)
            .lineaCaptura(LineaCaptura.generar(nc, adeudo.getIdAdeudo(), consecutivo, fechaLimite, adeudo.getMonto()))
            .monto(adeudo.getMonto())
            .estatus(EstatusReferencia.PENDIENTE)
            .fechaEmision(ahora)
            .fechaVencimiento(fechaLimite.atTime(LocalTime.MAX).withNano(0))
            .build());
        return PagosMapper.referencia(nueva);
    }

    @Transactional
    public List<ReferenciaDTO> buscarReferencias(String estatus, String numeroControl) {
        vencerReferencias();
        EstatusReferencia filtro = null;
        if (estatus != null && !estatus.isBlank()) {
            try {
                filtro = EstatusReferencia.valueOf(estatus.trim().toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException ex) {
                throw PagosException.invalido("Estatus inválido. Usa: " + Arrays.toString(EstatusReferencia.values()));
            }
        }
        String nc = numeroControl == null || numeroControl.isBlank() ? null : numeroControl.trim();
        return referenciaRepository.buscar(filtro, nc).stream().map(PagosMapper::referencia).toList();
    }

    @Transactional
    public ReferenciaDTO obtenerReferencia(Integer idReferencia) {
        vencerReferencias();
        return PagosMapper.referencia(buscarReferencia(idReferencia));
    }

    @Transactional
    public ReferenciaDTO cancelarReferencia(Integer idReferencia, CancelarReferenciaRequest req) {
        String motivo = texto(req == null ? null : req.motivo(), "motivo", 200);
        vencerReferencias();
        ReferenciaPago r = buscarReferencia(idReferencia);
        if (r.getEstatus() != EstatusReferencia.PENDIENTE) {
            throw PagosException.conflicto("Solo se puede cancelar una referencia PENDIENTE (actual: " + r.getEstatus() + ").");
        }
        r.setEstatus(EstatusReferencia.CANCELADO);
        r.setMotivoCancelacion(motivo);
        return PagosMapper.referencia(r);
    }

    // ------------------------------------------------------------------ recibo y resumen

    @Transactional(readOnly = true)
    public ReciboDTO recibo(Integer idReferencia) {
        ReferenciaPago r = buscarReferencia(idReferencia);
        if (r.getEstatus() != EstatusReferencia.CONCILIADO) {
            throw PagosException.conflicto("El recibo solo existe para pagos conciliados (estatus actual: " + r.getEstatus() + ").");
        }
        Alumno alumno = buscarAlumno(r.getNumeroControl());
        Adeudo a = r.getAdeudo();
        return new ReciboDTO(
            r.getFolioRecibo(),
            r.getFechaConciliacion(),
            PagosMapper.alumno(alumno),
            a.getIdAdeudo(),
            a.getConcepto(),
            a.getAreaOrigen(),
            r.getMonto(),
            PagosMapper.centavos(r.getMonto()),
            PagosMapper.MONEDA,
            r.getLineaCaptura(),
            r.getIdReferencia(),
            r.getFechaPago()
        );
    }

    @Transactional
    public ResumenPagosDTO resumen() {
        vencerReferencias();
        return new ResumenPagosDTO(
            adeudoRepository.countByPagadoFalse(),
            adeudoRepository.sumarMontoPendiente(),
            referenciaRepository.countByEstatus(EstatusReferencia.PENDIENTE),
            referenciaRepository.countByEstatus(EstatusReferencia.VENCIDO),
            referenciaRepository.countByEstatus(EstatusReferencia.CANCELADO),
            referenciaRepository.countByEstatus(EstatusReferencia.CONCILIADO),
            referenciaRepository.sumarMontoPorEstatus(EstatusReferencia.CONCILIADO)
        );
    }

    // ------------------------------------------------------------------ utilidades

    /** Pasa a VENCIDO las referencias pendientes cuya vigencia terminó. Llamar al inicio de la transacción. */
    void vencerReferencias() {
        referenciaRepository.vencerPendientes(reloj.ahora());
    }

    private Alumno buscarAlumno(String numeroControl) {
        if (numeroControl == null || numeroControl.isBlank()) {
            throw PagosException.invalido("Indica el número de control.");
        }
        return alumnoRepository.findById(numeroControl.trim())
            .orElseThrow(() -> PagosException.noEncontrado("No existe el alumno " + numeroControl.trim() + "."));
    }

    private ReferenciaPago buscarReferencia(Integer idReferencia) {
        return referenciaRepository.findConAdeudo(idReferencia)
            .orElseThrow(() -> PagosException.noEncontrado("No existe la referencia " + idReferencia + "."));
    }

    private static String texto(String valor, String campo, int max) {
        if (valor == null || valor.isBlank()) {
            throw PagosException.invalido("El campo '" + campo + "' es obligatorio.");
        }
        String limpio = valor.trim();
        if (limpio.length() > max) {
            throw PagosException.invalido("El campo '" + campo + "' admite máximo " + max + " caracteres.");
        }
        return limpio;
    }
}
