# PAIOS: Specification in Diagrams

A visual companion to [spec.md](spec.md). If the two disagree, `spec.md` wins.

**Legend**, where a diagram marks progress: solid green = built (M0 to M4.5), solid amber = in progress (M5), dashed grey = planned.

## 1. Priority hierarchy

The order in which areas compete for your attention. Trading is deliberately outside the ranking.

```mermaid
flowchart LR
    SE["1. Software Engineering<br/>first developer job<br/><i>takes the top focus slot</i>"]
    WB["2. Premium Website Business<br/><i>has a reserved slot</i>"]
    RO["3. RestOS<br/>discovery and validation<br/><i>fills spare capacity</i>"]
    TR["Trading<br/><i>listed as commitments only</i>"]

    SE --> WB --> RO
    RO ~~~ TR
```

## 2. System architecture

The browser only talks to Vite, and only the backend holds the API key.

```mermaid
flowchart TB
    subgraph machine["Your machine"]
        UI["React SPA<br/>TypeScript, Tailwind"]
        VITE["Vite dev server<br/>proxies /api and /actuator"]
        API["Spring Boot modular monolith<br/>127.0.0.1:8080"]
        AI["AiClient"]
        DB[("PostgreSQL 18")]
    end
    PROVIDER["OpenRouter, while developing<br/>nvidia/nemotron-3.5-super-vl:free<br/><i>Anthropic before deployment</i>"]

    UI -->|REST / JSON| VITE
    VITE --> API
    API -->|JPA, Flyway| DB
    API --> AI
    AI -->|HTTPS, structured output| PROVIDER

    classDef built fill:#dcfce7,stroke:#15803d,color:#14532d
    classDef planned fill:#f1f5f9,stroke:#64748b,color:#0f172a,stroke-dasharray:5 5
    classDef progress fill:#fef3c7,stroke:#b45309,color:#78350f
    class UI,VITE,API,DB built
    class AI,PROVIDER progress
```

## 3. Backend modules

Arrows mean "calls". A module reaches another through its **service**, never its repository. `priority` is plain Java with no Spring or database code.

```mermaid
flowchart TB
    dashboard["dashboard"]
    briefing["briefing"]
    priority["priority<br/>FocusPolicy<br/><i>pure Java</i>"]
    planning["planning<br/>plans, reviews, history"]
    task["task"]
    project["project"]
    common["common<br/>errors, clock, config, Host filter"]

    dashboard --> priority
    dashboard --> task
    dashboard --> project
    dashboard --> planning
    briefing --> dashboard
    task --> project
    planning --> task

    classDef built fill:#dcfce7,stroke:#15803d,color:#14532d
    classDef planned fill:#f1f5f9,stroke:#64748b,color:#0f172a,stroke-dasharray:5 5
    classDef progress fill:#fef3c7,stroke:#b45309,color:#78350f
    class common,project,task,planning,priority,dashboard built
    class briefing progress
```

Every module also uses `common`. Inside a module the layers only point downwards:

```mermaid
flowchart LR
    C["Controller<br/>HTTP, DTOs, validation"] --> S["Service<br/>business rules"] --> R["Repository<br/>data access"] --> D[("Table")]
```

## 4. Focus policy

Java chooses the three focus items. From M5, the AI explains them.

```mermaid
flowchart TB
    start(["All tasks"]) --> filter["Keep TODO or IN_PROGRESS<br/>in ACTIVE projects<br/>excluding Trading"]
    filter --> s1["<b>Slot 1</b><br/>best task from the highest-ranked<br/>area that has work"]
    s1 --> q2{"Overdue or due task<br/>in an area below slot 1?"}
    q2 -->|yes| s2a["<b>Slot 2</b><br/>that task"]
    q2 -->|no| s2b["<b>Slot 2</b><br/>next task of slot 1's area"]
    s2a --> s3["<b>Slot 3</b><br/>best remaining<br/>Website Business task"]
    s2b --> s3
    s3 --> out(["Up to 3 focus items"])
```

If a slot cannot be filled, it takes the next candidate by area rank.

**Sort order within one area**

```mermaid
flowchart LR
    a["Overdue or due"] --> b["Project priority"] --> c["Task priority"] --> w["In progress first"] --> d["Due date"] --> e["id"]
```

## 5. Briefing generation

`POST /api/briefings`. Only a validated response is saved, and no database transaction stays open while waiting for the AI.

```mermaid
sequenceDiagram
    actor You
    participant UI as React
    participant S as BriefingService
    participant D as DashboardService
    participant DB as PostgreSQL
    participant C as AiClient

    You->>UI: Generate briefing
    UI->>S: POST /api/briefings
    S->>DB: Count today's briefings
    alt daily cap of 5 reached
        S-->>UI: 429
    else API not configured
        S-->>UI: 503
    else allowed
        S->>D: Today's focus and attention
        D-->>S: Up to 3 focus tasks, in order (FocusPolicy)
        S->>C: Instructions + task data as JSON
        C-->>S: BriefingContent (JSON)
        alt outage, rate limit, refusal, truncated or invalid, or ids changed
            S-->>UI: 502, nothing saved
        else valid
            S->>DB: Save content, input snapshot, model, tokens
            S-->>UI: Briefing
            UI-->>You: Summary, focus, risks, concerns
        end
    end
```

The returned shape:

```mermaid
classDiagram
    class BriefingContent {
        String summary
        List~Focus~ focus
        List~String~ risks
        List~String~ concerns
    }
    class Focus {
        long taskId
        String reason
        String nextAction
    }
    BriefingContent "1" *-- "0..3" Focus
```

## 6. Database

`projects` (V1), `tasks` (V2), `daily_records` and `planned_tasks` (V3), and `daily_briefings` (V4).

```mermaid
erDiagram
    projects ||--o{ tasks : "has (delete restricted)"
    daily_records ||--o{ planned_tasks : "has (delete cascades)"
    tasks |o--o{ planned_tasks : "planned as (set null)"

    daily_records {
        date record_date PK
        varchar(200) outcome_1_to_3 "each with an achieved flag"
        varchar(4000) review_fields "five columns"
        timestamptz created_at "not null"
        timestamptz updated_at "not null"
    }

    planned_tasks {
        bigint id PK "identity"
        date record_date FK "not null, unique with task_id"
        bigint task_id FK "null once the task is deleted"
        int position "not null"
        varchar removed_title "kept for history"
        timestamptz removed_completed_at
    }

    projects {
        bigint id PK "identity"
        varchar(120) name "not null"
        varchar(30) category "not null"
        varchar(20) status "not null"
        varchar(10) priority "not null"
        varchar(2000) objective
        timestamptz created_at "not null"
        timestamptz updated_at "not null"
    }

    tasks {
        bigint id PK "identity"
        bigint project_id FK "not null, indexed"
        varchar(200) title "not null"
        varchar(2000) description
        varchar(20) status "not null, indexed with due_date"
        varchar(10) priority "not null"
        date due_date
        timestamptz completed_at
        timestamptz created_at "not null"
        timestamptz updated_at "not null"
    }

    daily_briefings {
        bigint id PK "identity"
        date briefing_date "not null, indexed"
        jsonb content "not null"
        jsonb input_snapshot "not null"
        int prompt_version "not null"
        varchar(30) provider "not null"
        varchar(120) model "not null"
        int input_tokens
        int output_tokens
        timestamptz created_at "not null"
    }
```

`daily_briefings` has no foreign key: it keeps a snapshot of what was sent, so later task edits do not rewrite history.

## 7. Allowed values

The spec defines these values but no transition rules, so any value may change to any other. They are stored as strings with `CHECK` constraints.

```mermaid
flowchart TB
    subgraph area["projects.category"]
        direction LR
        A1["SOFTWARE_ENGINEERING"] ~~~ A2["WEBSITE_BUSINESS"] ~~~ A3["RESTOS"] ~~~ A4["TRADING"]
    end
    subgraph ps["projects.status"]
        direction LR
        P1["PLANNED"] ~~~ P2["ACTIVE<br/><i>counts for focus</i>"] ~~~ P3["ON_HOLD"] ~~~ P4["COMPLETED"] ~~~ P5["ARCHIVED"]
    end
    subgraph ts["tasks.status"]
        direction LR
        T1["TODO<br/><i>counts for focus</i>"] ~~~ T2["IN_PROGRESS<br/><i>counts for focus</i>"] ~~~ T3["BLOCKED"] ~~~ T4["DONE"]
    end
    subgraph pr["priority (projects and tasks)"]
        direction LR
        R1["HIGH"] ~~~ R2["MEDIUM"] ~~~ R3["LOW"]
    end
    area ~~~ ps ~~~ ts ~~~ pr
```

## 8. REST API

```mermaid
flowchart LR
    root(["/api"])
    root --> pj["/projects"]
    root --> tk["/tasks"]
    root --> dy["/days"]
    dy --> dy1["GET history (from, to)<br/>GET /today, /{date}"]
    dy --> dy2["/{date}<br/>PUT plan, review, outcomes/{1-3}"]
    dy --> dy3["/{date}/tasks<br/>POST add one"]
    root --> fc["/focus<br/>GET (date)"]
    root --> db["/dashboard"]
    root --> br["/briefings"]

    pj --> pj1["GET list (status)<br/>POST create"]
    pj --> pj2["/{id}<br/>GET, PUT, DELETE"]
    pj2 --> pj3["/archive<br/>PUT"]
    tk --> tk1["GET list (projectId, status, priority, sort)<br/>POST create"]
    tk --> tk2["/{id}<br/>GET, PUT, DELETE"]
    tk2 --> tk3["/status<br/>PATCH"]
    db --> db1["GET focus, today's progress, attention,<br/>trading commitments, counts by area"]
    br --> br1["POST generate<br/>GET history (from, to)"]
    br --> br2["/latest<br/>GET"]
```

All errors use `ProblemDetail`:

| Status | Meaning |
|---|---|
| 400 | Validation failed |
| 404 | Not found |
| 409 | Conflict, no focus task, or a briefing already being generated |
| 429 | Daily briefing cap |
| 502 | AI call failed |
| 503 | AI not configured, or its key refused |

## 9. Folder structure

```mermaid
flowchart LR
    root["paios/"]
    root --> docs["docs/"]
    root --> scripts["scripts/<br/>database setup"]
    root --> be["backend/src/main/"]
    root --> fe["frontend/src/"]

    be --> java["java/dev/paios/"]
    be --> res["resources/<br/>application.yml, db/migration/"]
    java --> common["common/"]
    java --> project["project/<br/>Controller, Service,<br/>Repository, entity, dto/"]
    java --> task["task/"]
    java --> planning["planning/"]
    java --> priority["priority/"]
    java --> dashboard["dashboard/"]
    java --> briefing["briefing/<br/>and briefing/ai/"]

    fe --> api["api/"]
    fe --> shell["shell/<br/>layout, navigation, status"]
    fe --> hooks["hooks/"]
    fe --> features["features/<br/>assistant, dashboard, day, history, projects, tasks;<br/>later briefing"]
    fe --> components["components/"]

    classDef built fill:#dcfce7,stroke:#15803d,color:#14532d
    classDef progress fill:#fef3c7,stroke:#b45309,color:#78350f
    class root,docs,scripts,be,fe,java,res,common,api,project,task,planning,priority,dashboard,features,components,shell,hooks built
    class briefing progress
```

## 10. Security boundaries

What may cross each boundary, and what guards it.

```mermaid
flowchart LR
    web["Other websites<br/>and devices"]
    subgraph machine["Your machine"]
        direction LR
        ui["Browser"]
        guard["Guards<br/>127.0.0.1 only<br/>Host header check<br/>no CORS, JSON-only writes"]
        app["Backend<br/>API key from environment<br/>daily cap, max_tokens, timeout"]
        db[("PostgreSQL<br/>own role, not superuser")]
    end
    provider["AI provider<br/>OpenRouter, NVIDIA"]

    web -. blocked .-> guard
    ui --> guard --> app --> db
    app -->|"only the task fields needed, on a click"| provider
    provider -->|"validated, shown as plain text"| app
```

| Risk | Handled by |
|---|---|
| API key leak | Environment variable, backend only, `.env` ignored by Git |
| Sensitive data sent to the AI provider, which may train on it | Listed fields only, a notice beside the button. Keep personal and client details out of task and project names |
| Personal data in a public repo | No real data in seeds, fixtures or commits |
| Prompt injection from task text | Delimited data, no tools, code owns the order |
| Runaway use | Daily cap, `max_tokens`, no automatic generation |
| AI outage | Dashboard and focus list work without it |

## 11. Milestones

```mermaid
flowchart LR
    subgraph done["Built"]
        direction LR
        M0["M0 Skeletons, database<br/>2-3 h<br/><b>built</b>"]
        M1["M1 Projects<br/>3-4 h<br/><b>built</b>"]
        M2["M2 Tasks<br/>3-4 h<br/><b>built</b>"]
        M3["M3 Planning,<br/>reviews<br/>6-8 h<br/><b>built</b>"]
        M4["M4 Focus policy,<br/>dashboard<br/>5-7 h<br/><b>built</b>"]
        M45["M4.5 Visual redesign<br/>not estimated<br/><b>built</b>"]
    end
    subgraph now["In progress"]
        M5["M5 AI briefing<br/>4-5 h<br/><b>backend built</b>"]
    end
    subgraph next["Planned"]
        direction LR
        M6["M6 Hardening<br/>3-4 h"]
    end
    M0 --> M1 --> M2 --> M3 --> M4 --> M45 --> M5 --> M6

    classDef built fill:#dcfce7,stroke:#15803d,color:#14532d
    classDef planned fill:#f1f5f9,stroke:#64748b,color:#0f172a,stroke-dasharray:5 5
    classDef progress fill:#fef3c7,stroke:#b45309,color:#78350f
    class M0,M1,M2,M3,M4,M45 built
    class M5 progress
    class M6 planned
```

**Total milestone effort: 26-35 focused hours for M0 to M6, without M4.5.** These are estimates, not tracked actuals, and cover design, coding, tests, documentation and review, not development time alone. **If time runs short, cut first:** briefing history screen, filters, and frontend tests beyond the main pages.
