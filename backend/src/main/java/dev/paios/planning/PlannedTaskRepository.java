package dev.paios.planning;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

interface PlannedTaskRepository extends JpaRepository<PlannedTask, Long> {

    List<PlannedTask> findByRecordDateOrderByPositionAscIdAsc(LocalDate date);

    List<PlannedTask> findByRecordDateBetween(LocalDate from, LocalDate to);

    List<PlannedTask> findByTaskId(long taskId);
}
