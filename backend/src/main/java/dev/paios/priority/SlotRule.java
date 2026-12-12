package dev.paios.priority;

/** Why a task holds its place in the focus list. */
public enum SlotRule {
    /** Best task of the highest-ranked area that has work. */
    TOP_AREA,
    /** Overdue or due, in an area below the first pick's. */
    URGENT_ELSEWHERE,
    /** Next task of the first pick's area. */
    NEXT_IN_AREA,
    /** The slot reserved for the Website Business. */
    SECONDARY_AREA,
    /** No rule applied, so the next task by area rank. */
    FILL
}
