-- Never edit this file once applied. Change the schema with a new migration.
CREATE TABLE daily_records (
    record_date          date           PRIMARY KEY CHECK (record_date BETWEEN '2000-01-01' AND '2099-12-31'),
    outcome_1            varchar(200),
    outcome_1_achieved   boolean        NOT NULL DEFAULT false,
    outcome_2            varchar(200),
    outcome_2_achieved   boolean        NOT NULL DEFAULT false,
    outcome_3            varchar(200),
    outcome_3_achieved   boolean        NOT NULL DEFAULT false,
    accomplishments      varchar(4000),
    blockers             varchar(4000),
    lessons              varchar(4000),
    unfinished_work      varchar(4000),
    reflections          varchar(4000),
    created_at           timestamptz    NOT NULL,
    updated_at           timestamptz    NOT NULL,
    CONSTRAINT outcome_1_achieved_needs_text CHECK (NOT outcome_1_achieved OR outcome_1 IS NOT NULL),
    CONSTRAINT outcome_2_achieved_needs_text CHECK (NOT outcome_2_achieved OR outcome_2 IS NOT NULL),
    CONSTRAINT outcome_3_achieved_needs_text CHECK (NOT outcome_3_achieved OR outcome_3 IS NOT NULL)
);

CREATE TABLE planned_tasks (
    id                    bigint       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    record_date           date         NOT NULL REFERENCES daily_records (record_date) ON DELETE CASCADE,
    task_id               bigint       REFERENCES tasks (id) ON DELETE SET NULL,
    position              integer      NOT NULL CHECK (position >= 0),
    -- Filled when the task is deleted, so that history keeps what happened.
    removed_title         varchar(200),
    removed_completed_at  timestamptz,
    CONSTRAINT planned_tasks_once_per_day UNIQUE (record_date, task_id),
    CONSTRAINT planned_tasks_never_anonymous CHECK (task_id IS NOT NULL OR removed_title IS NOT NULL)
);

CREATE INDEX planned_tasks_task_id_idx ON planned_tasks (task_id);
