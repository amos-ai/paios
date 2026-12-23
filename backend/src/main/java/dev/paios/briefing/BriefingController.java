package dev.paios.briefing;

import java.time.LocalDate;
import java.util.List;

import dev.paios.briefing.dto.BriefingResponse;
import dev.paios.briefing.dto.LatestBriefingResponse;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/briefings")
class BriefingController {

    private final BriefingService service;

    BriefingController(BriefingService service) {
        this.service = service;
    }

    /**
     * Takes no input, but insists on JSON. Any website can make a browser send a plain POST to this
     * machine, while a JSON one needs a permission that we never give.
     */
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    BriefingResponse generate() {
        return service.generate();
    }

    @GetMapping("/latest")
    LatestBriefingResponse latest() {
        return service.latest();
    }

    @GetMapping
    List<BriefingResponse> history(@RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate to) {
        return service.history(from, to);
    }
}
