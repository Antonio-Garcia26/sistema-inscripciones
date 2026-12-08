package com.nube.inscripciones.pagos.repository;

import com.nube.inscripciones.pagos.entity.EstatusReferencia;
import com.nube.inscripciones.pagos.entity.ReferenciaPago;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ReferenciaPagoRepository extends JpaRepository<ReferenciaPago, Integer> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from ReferenciaPago r join fetch r.adeudo where r.lineaCaptura = :linea")
    Optional<ReferenciaPago> findByLineaCapturaParaActualizar(@Param("linea") String lineaCaptura);

    @Query("select r from ReferenciaPago r join fetch r.adeudo where r.idReferencia = :id")
    Optional<ReferenciaPago> findConAdeudo(@Param("id") Integer id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from ReferenciaPago r join fetch r.adeudo where r.idReferencia = :id")
    Optional<ReferenciaPago> findConAdeudoParaActualizar(@Param("id") Integer id);

    Optional<ReferenciaPago> findByLineaCaptura(String lineaCaptura);

    /** Referencias que todavía podrían recibir un pago (para sugerir correcciones). */
    @Query("""
        select r from ReferenciaPago r join fetch r.adeudo
        where r.estatus in (com.nube.inscripciones.pagos.entity.EstatusReferencia.PENDIENTE,
                            com.nube.inscripciones.pagos.entity.EstatusReferencia.VENCIDO)
          and r.monto = :monto
        """)
    List<ReferenciaPago> findCandidatasPorMonto(@Param("monto") BigDecimal monto);

    Optional<ReferenciaPago> findByAdeudoIdAdeudoAndEstatus(Integer idAdeudo, EstatusReferencia estatus);

    long countByAdeudoIdAdeudo(Integer idAdeudo);

    @Query("""
        select r from ReferenciaPago r join fetch r.adeudo
        where r.numeroControl = :nc
        order by r.fechaEmision desc
        """)
    List<ReferenciaPago> findByAlumno(@Param("nc") String numeroControl);

    @Query("""
        select r from ReferenciaPago r join fetch r.adeudo
        where (:estatus is null or r.estatus = :estatus)
          and (:nc is null or r.numeroControl = :nc)
        order by r.fechaEmision desc
        """)
    List<ReferenciaPago> buscar(@Param("estatus") EstatusReferencia estatus, @Param("nc") String numeroControl);

    long countByEstatus(EstatusReferencia estatus);

    @Query("select coalesce(sum(r.monto), 0) from ReferenciaPago r where r.estatus = :estatus")
    BigDecimal sumarMontoPorEstatus(@Param("estatus") EstatusReferencia estatus);

    /** Marca como VENCIDO todo lo PENDIENTE cuya vigencia ya pasó. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
        update ReferenciaPago r set r.estatus = com.nube.inscripciones.pagos.entity.EstatusReferencia.VENCIDO
        where r.estatus = com.nube.inscripciones.pagos.entity.EstatusReferencia.PENDIENTE
          and r.fechaVencimiento < :ahora
        """)
    int vencerPendientes(@Param("ahora") LocalDateTime ahora);

    @Query(value = "SELECT nextval('pagos.seq_folio_recibo')", nativeQuery = true)
    long siguienteFolio();
}
