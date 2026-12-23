package dev.paios.briefing;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

interface BriefingRepository extends JpaRepository<Briefing, Long> {

    long countByBriefingDate(LocalDate date);

    Optional<Briefing> findFirstByOrderByIdDesc();

    List<Briefing> findByBriefingDateBetweenOrderByIdDesc(LocalDate from, LocalDate to);
}
