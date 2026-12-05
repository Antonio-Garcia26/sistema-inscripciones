package com.nube.inscripciones.pagos.repository;

import com.nube.inscripciones.pagos.entity.Adeudo;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface AdeudoRepository extends JpaRepository<Adeudo, Integer> {

    List<Adeudo> findByNumeroControlOrderByPagadoAscFechaRegistroDesc(String numeroControl);

    List<Adeudo> findByNumeroControlAndPagadoFalse(String numeroControl);

    long countByPagadoFalse();

    @Query("select coalesce(sum(a.monto), 0) from Adeudo a where a.pagado = false")
    BigDecimal sumarMontoPendiente();

    /** Bloquea el renglón del adeudo para evitar emitir o conciliar dos veces en paralelo. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Adeudo a where a.idAdeudo = :id")
    Optional<Adeudo> findByIdParaActualizar(@Param("id") Integer id);
}
