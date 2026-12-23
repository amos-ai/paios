package dev.paios.briefing;

import java.util.List;

import dev.paios.briefing.ai.AiException;
import dev.paios.briefing.ai.AiException.Kind;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

/**
 * Decides whether an answer can be used, whatever the provider promised about the schema. It can
 * check the tasks, their order and the shape, but not whether what is said is true.
 */
final class ResponseValidator {

    static final int MAX_ITEMS = 5;
    static final int MAX_SUMMARY = 1000;
    static final int MAX_TEXT = 500;

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private ResponseValidator() {
    }

    /** chosen holds the ids of the focus tasks in Java's order. */
    static BriefingContent validate(String answer, List<Long> chosen) {
        BriefingContent content;
        try {
            content = JSON.readValue(answer, BriefingContent.class);
        } catch (JacksonException e) {
            // Without the cause: its message quotes the answer.
            throw invalid("is not in the agreed format");
        }
        if (content == null || content.focus() == null || content.focus().contains(null)) {
            throw invalid("is not in the agreed format");
        }
        if (!content.focus().stream().map(BriefingContent.Focus::taskId).toList().equals(chosen)) {
            throw invalid("changed the focus tasks or their order");
        }
        return new BriefingContent(text(content.summary(), MAX_SUMMARY),
                content.focus().stream()
                        .map(item -> new BriefingContent.Focus(item.taskId(), text(item.reason(), MAX_TEXT),
                                text(item.nextAction(), MAX_TEXT)))
                        .toList(),
                texts(content.risks()), texts(content.concerns()));
    }

    private static List<String> texts(List<String> values) {
        if (values == null || values.size() > MAX_ITEMS) {
            throw invalid("has a list that is missing or too long");
        }
        return values.stream().map(value -> text(value, MAX_TEXT)).toList();
    }

    private static String text(String value, int max) {
        // PostgreSQL cannot store the character 0.
        if (value == null || value.isBlank() || value.strip().length() > max || value.indexOf('\0') >= 0) {
            throw invalid("has a text that is empty, too long or unreadable");
        }
        return value.strip();
    }

    private static AiException invalid(String problem) {
        return new AiException(Kind.INVALID, "The AI's answer could not be used: it " + problem);
    }
}
