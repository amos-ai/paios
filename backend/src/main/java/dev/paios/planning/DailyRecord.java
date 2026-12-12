package dev.paios.planning;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** One day: its outcomes and its review. The planned tasks are separate rows. */
@Entity
@Table(name = "daily_records")
class DailyRecord {

    static final int OUTCOMES = 3;

    @Id
    private LocalDate recordDate;

    @Column(name = "outcome_1")
    private String outcome1;
    @Column(name = "outcome_1_achieved")
    private boolean outcome1Achieved;
    @Column(name = "outcome_2")
    private String outcome2;
    @Column(name = "outcome_2_achieved")
    private boolean outcome2Achieved;
    @Column(name = "outcome_3")
    private String outcome3;
    @Column(name = "outcome_3_achieved")
    private boolean outcome3Achieved;

    private String accomplishments;
    private String blockers;
    private String lessons;
    private String unfinishedWork;
    private String reflections;
    private Instant createdAt;
    private Instant updatedAt;

    /** For JPA. */
    protected DailyRecord() {
    }

    DailyRecord(LocalDate recordDate, Instant now) {
        this.recordDate = recordDate;
        this.createdAt = now;
        this.updatedAt = now;
    }

    /** A tick belongs to its wording: it survives only if the text at that position is unchanged. */
    void setOutcomes(List<String> texts, Instant now) {
        String first = at(texts, 0);
        String second = at(texts, 1);
        String third = at(texts, 2);
        outcome1Achieved = outcome1Achieved && Objects.equals(outcome1, first);
        outcome2Achieved = outcome2Achieved && Objects.equals(outcome2, second);
        outcome3Achieved = outcome3Achieved && Objects.equals(outcome3, third);
        outcome1 = first;
        outcome2 = second;
        outcome3 = third;
        updatedAt = now;
    }

    void setReview(String accomplishments, String blockers, String lessons, String unfinishedWork,
            String reflections, Instant now) {
        this.accomplishments = accomplishments;
        this.blockers = blockers;
        this.lessons = lessons;
        this.unfinishedWork = unfinishedWork;
        this.reflections = reflections;
        this.updatedAt = now;
    }

    /** position is 1 to 3. */
    void setAchieved(int position, boolean achieved, Instant now) {
        switch (position) {
            case 1 -> outcome1Achieved = achieved;
            case 2 -> outcome2Achieved = achieved;
            case 3 -> outcome3Achieved = achieved;
            default -> throw new IllegalArgumentException("No outcome " + position);
        }
        updatedAt = now;
    }

    /** position is 1 to 3. Null if that outcome is empty. */
    String outcome(int position) {
        return switch (position) {
            case 1 -> outcome1;
            case 2 -> outcome2;
            case 3 -> outcome3;
            default -> null;
        };
    }

    boolean achieved(int position) {
        return switch (position) {
            case 1 -> outcome1Achieved;
            case 2 -> outcome2Achieved;
            case 3 -> outcome3Achieved;
            default -> false;
        };
    }

    boolean reviewed() {
        return accomplishments != null || blockers != null || lessons != null || unfinishedWork != null
                || reflections != null;
    }

    private static String at(List<String> texts, int index) {
        return index < texts.size() ? texts.get(index) : null;
    }

    LocalDate getRecordDate() {
        return recordDate;
    }

    String getAccomplishments() {
        return accomplishments;
    }

    String getBlockers() {
        return blockers;
    }

    String getLessons() {
        return lessons;
    }

    String getUnfinishedWork() {
        return unfinishedWork;
    }

    String getReflections() {
        return reflections;
    }
}
