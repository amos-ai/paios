package dev.paios.briefing;

import static dev.paios.briefing.Samples.answer;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;

import java.util.List;
import java.util.stream.Stream;

import dev.paios.briefing.ai.AiException;
import dev.paios.briefing.ai.AiException.Kind;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

class ResponseValidatorTest {

    private static final String GOOD = answer(41L, 7L, 23L);

    @Test
    void acceptsTheChosenTasksInOrderAndTrimsTheTexts() {
        BriefingContent content = ResponseValidator.validate(GOOD.replace("A full day.", "  A full day.\\n"),
                Samples.CHOSEN);

        assertThat(content.summary()).isEqualTo("A full day.");
        assertThat(content.focus()).extracting(BriefingContent.Focus::nextAction)
                .containsExactly("Step 41", "Step 7", "Step 23");
        assertThat(content.risks()).containsExactly("One is late.");
        assertThat(content.concerns()).isEmpty();
    }

    @Test
    void acceptsTextsAtTheirLimitsAndExtraFields() {
        String answer = GOOD.replace("A full day.", "x".repeat(ResponseValidator.MAX_SUMMARY))
                .replace("Reason 41", "x".repeat(ResponseValidator.MAX_TEXT))
                .replace("\"concerns\":[]", "\"concerns\":[\"1\",\"2\",\"3\",\"4\",\"5\"],\"mood\":\"good\"");

        assertThat(ResponseValidator.validate(answer, Samples.CHOSEN).concerns()).hasSize(5);
    }

    static Stream<String> unusable() {
        return Stream.of(
                // other tasks, or another order
                answer(7L, 41L, 23L), answer(41L, 7L), answer(41L, 7L, 23L, 30L), answer(41L, 7L, 7L),
                answer(41L, 7L, 99L), GOOD.replaceAll("\"focus\":\\[.*?]", "\"focus\":[]"),
                // another shape
                "", "Sure! Here it is", "null", "[]", "{}", "```json\n" + GOOD + "\n```", GOOD + " And more",
                GOOD.substring(0, 80), GOOD.replaceAll("\"focus\":\\[.*?]", "\"focus\":[null]"),
                GOOD.replace("\"taskId\":41", "\"taskId\":null"), GOOD.replace("\"taskId\":41", "\"taskId\":\"first\""),
                GOOD.replace("\"risks\":[\"One is late.\"]", "\"risks\":\"One is late.\""),
                // texts that are missing or too long
                GOOD.replace("A full day.", " "), GOOD.replace("\"A full day.\"", "null"),
                GOOD.replace("Reason 7", ""), GOOD.replace("\"Step 23\"", "null"),
                GOOD.replace("One is late.", ""), GOOD.replace(",\"concerns\":[]", ""),
                GOOD.replace("A full day.", "x".repeat(ResponseValidator.MAX_SUMMARY + 1)),
                GOOD.replace("Step 41", "x".repeat(ResponseValidator.MAX_TEXT + 1)),
                GOOD.replace("Step 41", "Step\\u0000"),
                GOOD.replace("\"concerns\":[]", "\"concerns\":[\"1\",\"2\",\"3\",\"4\",\"5\",\"6\"]"));
    }

    @ParameterizedTest
    @MethodSource("unusable")
    void refusesAnythingElse(String answer) {
        AiException failure = catchThrowableOfType(AiException.class,
                () -> ResponseValidator.validate(answer, Samples.CHOSEN));

        assertThat(failure.kind()).isEqualTo(Kind.INVALID);
    }

    @Test
    void worksWithASingleTask() {
        assertThat(ResponseValidator.validate(answer(41L), List.of(41L)).focus()).hasSize(1);
    }
}
