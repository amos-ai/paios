-- Never edit this file once applied. Change the schema with a new migration.
CREATE TABLE daily_briefings (
    id              bigint       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    briefing_date   date         NOT NULL CHECK (briefing_date BETWEEN '2000-01-01' AND '2099-12-31'),
    content         jsonb        NOT NULL CHECK (jsonb_typeof(content) = 'object'),
    -- The task data that was sent. No foreign key to tasks: a briefing is a record of that moment.
    input_snapshot  jsonb        NOT NULL CHECK (jsonb_typeof(input_snapshot) = 'object'),
    prompt_version  integer      NOT NULL CHECK (prompt_version > 0),
    provider        varchar(30)  NOT NULL,
    model           varchar(120) NOT NULL,
    -- Not every provider gives these.
    input_tokens    integer      CHECK (input_tokens >= 0),
    output_tokens   integer      CHECK (output_tokens >= 0),
    created_at      timestamptz  NOT NULL
);

CREATE INDEX daily_briefings_briefing_date_idx ON daily_briefings (briefing_date);
