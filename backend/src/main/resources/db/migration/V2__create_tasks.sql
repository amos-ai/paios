-- Never edit this file once applied. Change the schema with a new migration.
CREATE TABLE tasks (
    id            bigint         GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    project_id    bigint         NOT NULL REFERENCES projects (id) ON DELETE RESTRICT,
    title         varchar(200)   NOT NULL CHECK (btrim(title) <> ''),
    description   varchar(2000),
    priority      varchar(10)    NOT NULL CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW')),
    status        varchar(20)    NOT NULL CHECK (status IN ('TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE')),
    due_date      date           CHECK (due_date BETWEEN '2000-01-01' AND '2099-12-31'),
    completed_at  timestamptz,
    created_at    timestamptz    NOT NULL,
    updated_at    timestamptz    NOT NULL,
    CONSTRAINT tasks_completed_when_done CHECK ((status = 'DONE') = (completed_at IS NOT NULL))
);

CREATE INDEX tasks_project_id_idx ON tasks (project_id);
CREATE INDEX tasks_status_due_date_idx ON tasks (status, due_date);
