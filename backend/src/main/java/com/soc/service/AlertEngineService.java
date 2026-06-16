package com.soc.service;

import com.soc.model.Alert;
import com.soc.model.DetectionRule;
import com.soc.model.LogEvent;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.logging.Logger;
import java.util.stream.Collectors;

/**
 * Alert Detection Engine.
 *
 * Evaluates processed events against detection rules and generates
 * security alerts when thresholds are breached.
 *
 * Educational Rules:
 *   Rule 1 — Repeated Failed Login:    >= 3  LOGIN_FAILED  → HIGH
 *   Rule 2 — Authentication Spike:     >= 10 LOGIN_FAILED  → CRITICAL
 *   Rule 3 — High Error Volume:        >= 20 ERROR events  → MEDIUM
 *   Rule 4 — Brute Force Indicator:    >= 5  LOGIN_FAILED
 *             from the same user       → HIGH
 */
@Service
public class AlertEngineService {

    private static final Logger log = Logger.getLogger(AlertEngineService.class.getName());

    private final RuleService ruleService;

    public AlertEngineService(RuleService ruleService) {
        this.ruleService = ruleService;
    }

    /**
     * Analyze a batch of events and return any newly generated alerts.
     *
     * @param events list of LogEvent objects from the current upload batch
     * @return list of Alert objects generated
     */
    public List<Alert> analyzeEvents(List<LogEvent> events) {
        if (events == null || events.isEmpty()) return Collections.emptyList();

        List<Alert> generatedAlerts = new ArrayList<>();
        List<DetectionRule> rules = ruleService.getAllRules();

        for (DetectionRule rule : rules) {
            if (!rule.isEnabled()) continue;

            List<LogEvent> matching = events.stream()
                .filter(e -> rule.getEventType().equalsIgnoreCase(e.getEventType()))
                .collect(Collectors.toList());

            if (matching.size() >= rule.getThreshold()) {
                Alert alert = buildAlert(rule, matching);
                generatedAlerts.add(alert);
                log.info("Alert generated: " + alert.getAlertName() +
                         " [" + alert.getAlertSeverity() + "] — " + matching.size() +
                         " matching events");
            }
        }

        // Additional: per-user brute-force detection
        generatedAlerts.addAll(detectPerUserBruteForce(events));

        return generatedAlerts;
    }

    /**
     * Detect repeated failed logins from the same user within the batch.
     * Threshold: >= 3 LOGIN_FAILED from same user → HIGH alert.
     */
    private List<Alert> detectPerUserBruteForce(List<LogEvent> events) {
        List<Alert> alerts = new ArrayList<>();

        Map<String, Long> failedByUser = events.stream()
            .filter(e -> "LOGIN_FAILED".equalsIgnoreCase(e.getEventType()))
            .collect(Collectors.groupingBy(
                e -> e.getUser() != null ? e.getUser() : "unknown",
                Collectors.counting()
            ));

        failedByUser.forEach((user, count) -> {
            if (count >= 3) {
                String severity = count >= 8 ? "CRITICAL" : "HIGH";
                Alert alert = new Alert(
                    "ALT-BF-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(),
                    "Brute Force Attempt Detected",
                    severity,
                    String.format("User '%s' had %d consecutive failed login attempts. " +
                                  "Possible brute-force attack or compromised credentials.", user, count),
                    "BRUTE_FORCE_DETECTION",
                    count.intValue()
                );
                alerts.add(alert);
            }
        });

        return alerts;
    }

    /**
     * Build an Alert from a matching rule and its events.
     */
    private Alert buildAlert(DetectionRule rule, List<LogEvent> matchingEvents) {
        String alertId = "ALT-" + rule.getRuleId().substring(0, 4).toUpperCase() +
                         "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

        String reason = String.format(
            "Rule '%s' triggered: %d '%s' events detected (threshold: %d). %s",
            rule.getName(),
            matchingEvents.size(),
            rule.getEventType(),
            rule.getThreshold(),
            rule.getDescription()
        );

        Alert alert = new Alert(
            alertId,
            rule.getName(),
            rule.getAlertSeverity(),
            reason,
            rule.getRuleId(),
            matchingEvents.size()
        );

        // Store IDs of first 20 related events
        alert.setRelatedEventIds(
            matchingEvents.stream()
                .limit(20)
                .map(LogEvent::getId)
                .collect(Collectors.toList())
        );

        return alert;
    }
}
