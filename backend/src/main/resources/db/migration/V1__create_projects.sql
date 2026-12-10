-- Never edit this file once applied. Change the schema with a new migration.
CREATE TABLE projects (
    id          bigint        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        varchar(120)  NOT NULL CHECK (btrim(name) <> ''),
    category    varchar(30)   NOT NULL
                CHECK (category IN ('SOFTWARE_ENGINEERING', 'WEBSITE_BUSINESS', 'RESTOS', 'TRADING')),
    priority    varchar(10)   NOT NULL CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW')),
    status      varchar(20)   NOT NULL
                CHECK (status IN ('PLANNED', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED')),
    objective   varchar(2000),
    created_at  timestamptz   NOT NULL,
    updated_at  timestamptz   NOT NULL
);
