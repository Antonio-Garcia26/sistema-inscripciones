package com.nube.inscripciones.pagos.repository;

import com.nube.inscripciones.pagos.entity.EstatusRevision;
import com.nube.inscripciones.pagos.entity.MovimientoBancario;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MovimientoBancarioRepository extends JpaRepository<MovimientoBancario, Integer> {

    Optional<MovimientoBancario> findFirstByFolioBancarioOrderByIdMovimientoAsc(String folioBancario);

    @Query("""
        select m from MovimientoBancario m join fetch m.lote
        where m.revision = :revision
        order by m.idMovimiento desc
        """)
    List<MovimientoBancario> findByRevision(@Param("revision") EstatusRevision revision);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from MovimientoBancario m where m.idMovimiento = :id")
    Optional<MovimientoBancario> findByIdParaActualizar(@Param("id") Integer id);
}
