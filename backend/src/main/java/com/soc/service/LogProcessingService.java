package com.soc.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.soc.model.LogEvent;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.logging.Logger;

/**
 * Parses uploaded log files (TXT or JSON) into normalized LogEvent objects.
 *
 * Supported TXT format:
 *   2026-06-16 LOGIN_FAILED user2
 *   2026-06-16 ERROR database
 *
 * Supported JSON format (array):
 *   [{"timestamp":"2026-06-16","event":"LOGIN_FAILED","user":"user2","severity":"HIGH"}, ...]
 */
@Service
public class LogProcessingService {

    private static final Logger log = Logger.getLogger(LogProcessingService.class.getName());

    private final ObjectMapper objectMapper = new ObjectMapper();

    /** Severity map based on event type (for TXT format where severity is not provided). */
    private static final Map<String, String> EVENT_SEVERITY_MAP = Map.of(
        "LOGIN_FAILED",  "HIGH",
        "ERROR",         "MEDIUM",
        "WARNING",       "MEDIUM",
        "LOGIN_SUCCESS", "INFO",
        "LOGOUT",        "LOW"
    );

    /**
     * Parse a multipart file and return a list of LogEvent objects.
     *
     * @param file uploaded log file (TXT, LOG, or JSON)
     * @return list of parsed events
     */
    public List<LogEvent> parseFile(MultipartFile file) throws Exception {
        String filename = Objects.requireNonNull(file.getOriginalFilename(), "Filename required").toLowerCase();

        if (filename.endsWith(".json")) {
            return parseJsonFile(file);
        } else {
            // .txt or .log
            return parseTxtFile(file);
        }
    }

    // ── TXT / LOG Parsing ─────────────────────────────────────────────
    private List<LogEvent> parseTxtFile(MultipartFile file) throws Exception {
        List<LogEvent> events = new ArrayList<>();
        int lineNum = 0;

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {

            String line;
            while ((line = reader.readLine()) != null) {
                lineNum++;
                line = line.trim();
                if (line.isEmpty() || line.startsWith("#")) continue;

                LogEvent event = parseTxtLine(line, lineNum);
                if (event != null) events.add(event);
            }
        }

        log.info("Parsed " + events.size() + " events from TXT file (" + lineNum + " lines)");
        return events;
    }

    /**
     * Parse a single TXT log line.
     * Expected formats:
     *   2026-06-16 EVENT_TYPE user
     *   2026-06-16T12:00:00 EVENT_TYPE user
     */
    private LogEvent parseTxtLine(String line, int lineNum) {
        try {
            String[] parts = line.trim().split("\\s+", 3);
            if (parts.length < 2) {
                log.warning("Skipping malformed line " + lineNum + ": " + line);
                return null;
            }

            String timestamp = parts[0];
            String eventType = parts[1].toUpperCase();
            String user      = parts.length >= 3 ? parts[2] : "system";

            String severity = EVENT_SEVERITY_MAP.getOrDefault(eventType, "INFO");

            LogEvent event = new LogEvent(
                UUID.randomUUID().toString(),
                line,
                timestamp,
                eventType,
                user,
                severity
            );
            return event;

        } catch (Exception e) {
            log.warning("Failed to parse line " + lineNum + ": " + e.getMessage());
            return null;
        }
    }

    // ── JSON Parsing ──────────────────────────────────────────────────
    private List<LogEvent> parseJsonFile(MultipartFile file) throws Exception {
        List<LogEvent> events = new ArrayList<>();

        byte[] bytes = file.getBytes();
        JsonNode root = objectMapper.readTree(bytes);

        if (!root.isArray()) {
            throw new IllegalArgumentException("JSON log file must be an array of event objects.");
        }

        for (JsonNode node : root) {
            LogEvent event = parseJsonNode(node);
            if (event != null) events.add(event);
        }

        log.info("Parsed " + events.size() + " events from JSON file");
        return events;
    }

    private LogEvent parseJsonNode(JsonNode node) {
        try {
            String timestamp = getTextOrDefault(node, "timestamp", "");
            String eventType = getTextOrDefault(node, "event", "UNKNOWN").toUpperCase();
            String user      = getTextOrDefault(node, "user", getTextOrDefault(node, "source", "system"));
            String severity  = getTextOrDefault(node, "severity",
                                   EVENT_SEVERITY_MAP.getOrDefault(eventType, "INFO"));

            String rawLine = String.format("%s %s %s", timestamp, eventType, user);

            return new LogEvent(
                UUID.randomUUID().toString(),
                rawLine,
                timestamp,
                eventType,
                user,
                severity.toUpperCase()
            );
        } catch (Exception e) {
            log.warning("Failed to parse JSON node: " + e.getMessage());
            return null;
        }
    }

    private String getTextOrDefault(JsonNode node, String field, String defaultVal) {
        JsonNode n = node.get(field);
        return (n != null && !n.isNull()) ? n.asText() : defaultVal;
    }
}
