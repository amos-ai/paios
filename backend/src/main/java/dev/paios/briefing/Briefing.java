package dev.paios.briefing;

import java.time.Instant;
import java.time.LocalDate;

import dev.paios.briefing.ai.AiReply;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import org.hibernate.annotations.Immutable;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** A briefing as it was generated. It never changes afterwards. */
@Entity
@Immutable
@Table(name = "daily_briefings")
class Briefing {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private LocalDate briefingDate;

    @JdbcTypeCode(SqlTypes.JSON)
    private BriefingContent content;

    @JdbcTypeCode(SqlTypes.JSON)
    private BriefingContext inputSnapshot;

    private int promptVersion;
    private String provider;
    private String model;
    private Integer inputTokens;
    private Integer outputTokens;
    private Instant createdAt;

    protected Briefing() {
        // for JPA
    }

    /** The date is the day the briefing is about, even if it was finished after midnight. */
    Briefing(BriefingContext input, BriefingContent content, int promptVersion, AiReply reply, Instant now) {
        this.briefingDate = input.date();
        this.content = content;
        this.inputSnapshot = input;
        this.promptVersion = promptVersion;
        this.provider = reply.provider();
        this.model = reply.model();
        this.inputTokens = reply.inputTokens();
        this.outputTokens = reply.outputTokens();
        this.createdAt = now;
    }

    Long getId() {
        return id;
    }

    LocalDate getBriefingDate() {
        return briefingDate;
    }

    BriefingContent getContent() {
        return content;
    }

    BriefingContext getInputSnapshot() {
        return inputSnapshot;
    }

    int getPromptVersion() {
        return promptVersion;
    }

    String getProvider() {
        return provider;
    }

    String getModel() {
        return model;
    }

    Integer getInputTokens() {
        return inputTokens;
    }

    Integer getOutputTokens() {
        return outputTokens;
    }

    Instant getCreatedAt() {
        return createdAt;
    }
}
