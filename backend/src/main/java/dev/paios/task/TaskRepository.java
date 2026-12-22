package dev.paios.task;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

interface TaskRepository extends JpaRepository<Task, Long> {

    List<Task> findByStatusIn(Collection<TaskStatus> statuses);

    List<Task> findByProjectIdAndStatusIn(long projectId, Collection<TaskStatus> statuses);

    long countByProjectId(long projectId);
}
