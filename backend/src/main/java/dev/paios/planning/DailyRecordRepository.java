package dev.paios.planning;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

interface DailyRecordRepository extends JpaRepository<DailyRecord, LocalDate> {

    List<DailyRecord> findByRecordDateBetween(LocalDate from, LocalDate to);
}
