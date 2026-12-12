package dev.paios.common;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.time.LocalDate;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;

/** Catches typos such as the year 20266. Matches the CHECK constraints on date columns. */
@Target({ ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT })
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = ReasonableDate.Validator.class)
public @interface ReasonableDate {

    String message() default "must be between 2000-01-01 and 2099-12-31";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<ReasonableDate, LocalDate> {

        @Override
        public boolean isValid(LocalDate date, ConstraintValidatorContext context) {
            return date == null || isReasonable(date);
        }

        /** For dates that are checked outside bean validation, such as one taken from a URL. */
        public static boolean isReasonable(LocalDate date) {
            return date.getYear() >= 2000 && date.getYear() <= 2099;
        }
    }
}
