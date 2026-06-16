package com.soc.controller;

import com.soc.model.Alert;
import com.soc.model.LogEvent;
import com.soc.service.AlertEngineService;
import com.soc.service.ElasticsearchService;
import com.soc.service.EventStore;
import com.soc.service.LogProcessingService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.*;
import java.util.logging.Logger;

/**
 * REST controller for log upload and processing.
 * POST /logs/upload — Accept multipart log file (.txt, .log, .json)
 */
@RestController
@RequestMapping("/logs")
public class LogController {

    private static final Logger log = Logger.getLogger(LogController.class.getName());

    private final LogProcessingService logProcessingService;
    private final AlertEngineService   alertEngineService;
    private final ElasticsearchService elasticsearchService;
    private final EventStore           eventStore;

    public LogController(LogProcessingService logProcessingService,
                         AlertEngineService alertEngineService,
                         ElasticsearchService elasticsearchService,
                         EventStore eventStore) {
        this.logProcessingService = logProcessingService;
        this.alertEngineService   = alertEngineService;
        this.elasticsearchService = elasticsearchService;
        this.eventStore           = eventStore;
    }

    /**
     * POST /logs/upload
     * Accepts a multipart log file, parses it, runs detection rules,
     * and returns a processing summary.
     */
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> uploadLogs(
            @RequestParam("file") MultipartFile file) {

        // ── Validation ────────────────────────────────────────────
        if (file.isEmpty()) {
            return ResponseEntity.badRequest()
                .body(Map.of("error", "File is empty."));
        }

        String filename = Optional.ofNullable(file.getOriginalFilename())
                                  .orElse("").toLowerCase();

        if (!filename.endsWith(".txt") && !filename.endsWith(".log")
                && !filename.endsWith(".json")) {
            return ResponseEntity.badRequest()
                .body(Map.of("error", "Unsupported file type. Use .txt, .log, or .json"));
        }

        if (file.getSize() > 10L * 1024 * 1024) {
            return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE)
                .body(Map.of("error", "File exceeds 10 MB limit."));
        }

        try {
            // 1. Parse
            List<LogEvent> events = logProcessingService.parseFile(file);
            log.info("Parsed " + events.size() + " events from: " + filename);

            // 2. Store events
            eventStore.addAllEvents(events);

            // 3. Run detection engine
            List<Alert> newAlerts = alertEngineService.analyzeEvents(events);
            eventStore.addAllAlerts(newAlerts);
            log.info("Generated " + newAlerts.size() + " alert(s) from batch");

            // 4. Forward to Elasticsearch (graceful degradation)
            events.forEach(elasticsearchService::indexEvent);
            newAlerts.forEach(elasticsearchService::indexAlert);

            // 5. Build response
            Map<String, Object> response = new LinkedHashMap<>();
            response.put("success",          true);
            response.put("filename",          file.getOriginalFilename());
            response.put("fileSizeBytes",     file.getSize());
            response.put("eventsProcessed",   events.size());
            response.put("alertsGenerated",   newAlerts.size());
            response.put("errors",            0);
            response.put("totalEventsStored", eventStore.getEventCount());
            response.put("totalAlertsStored", eventStore.getAlertCount());

            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                .body(Map.of("error", e.getMessage()));

        } catch (Exception e) {
            log.severe("Log upload failed: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", "Processing failed: " + e.getMessage()));
        }
    }
}
