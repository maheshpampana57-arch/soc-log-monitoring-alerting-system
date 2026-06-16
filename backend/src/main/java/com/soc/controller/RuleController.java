package com.soc.controller;

import com.soc.model.DetectionRule;
import com.soc.service.ElasticsearchService;
import com.soc.service.EventStore;
import com.soc.service.RuleService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST controller for detection rules and system health.
 *
 * GET  /health           — System health check
 * GET  /rules            — List all detection rules
 * POST /rules/create     — Create a new rule
 * DELETE /rules/{id}     — Delete a rule
 */
@RestController
public class RuleController {

    private final RuleService          ruleService;
    private final ElasticsearchService elasticsearchService;
    private final EventStore           eventStore;

    public RuleController(RuleService ruleService,
                          ElasticsearchService elasticsearchService,
                          EventStore eventStore) {
        this.ruleService          = ruleService;
        this.elasticsearchService = elasticsearchService;
        this.eventStore           = eventStore;
    }

    // ── Health ─────────────────────────────────────────────────────
    /**
     * GET /health
     * Returns application and Elasticsearch health status.
     */
    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        boolean esHealthy = elasticsearchService.isHealthy();
        long activeRules  = ruleService.getAllRules().stream()
                                       .filter(DetectionRule::isEnabled).count();
        return ResponseEntity.ok(Map.of(
            "status",          "UP",
            "application",     "SOC Log Monitoring System",
            "version",         "1.0.0",
            "elasticsearch",   esHealthy ? "UP" : "DEGRADED",
            "eventsStored",    eventStore.getEventCount(),
            "alertsGenerated", eventStore.getAlertCount(),
            "rulesActive",     activeRules
        ));
    }

    // ── Rules ──────────────────────────────────────────────────────
    /** GET /rules — List all detection rules */
    @GetMapping("/rules")
    public ResponseEntity<List<DetectionRule>> getRules() {
        return ResponseEntity.ok(ruleService.getAllRules());
    }

    /**
     * POST /rules/create — Create a new detection rule.
     *
     * Body: {
     *   "name": "Custom Rule",
     *   "description": "...",
     *   "eventType": "LOGIN_FAILED",
     *   "threshold": 5,
     *   "alertSeverity": "HIGH"
     * }
     */
    @PostMapping("/rules/create")
    public ResponseEntity<?> createRule(@RequestBody DetectionRule rule) {
        if (rule.getName() == null || rule.getName().isBlank())
            return ResponseEntity.badRequest().body(Map.of("error", "Rule name is required."));
        if (rule.getEventType() == null || rule.getEventType().isBlank())
            return ResponseEntity.badRequest().body(Map.of("error", "eventType is required."));
        if (rule.getThreshold() <= 0)
            return ResponseEntity.badRequest().body(Map.of("error", "threshold must be > 0."));

        if (rule.getAlertSeverity() == null || rule.getAlertSeverity().isBlank())
            rule.setAlertSeverity("MEDIUM");

        DetectionRule saved = ruleService.addRule(rule);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    /** DELETE /rules/{ruleId} */
    @DeleteMapping("/rules/{ruleId}")
    public ResponseEntity<Void> deleteRule(@PathVariable String ruleId) {
        return ruleService.deleteRule(ruleId)
            ? ResponseEntity.noContent().build()
            : ResponseEntity.notFound().build();
    }
}
