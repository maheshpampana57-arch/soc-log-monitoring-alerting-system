package com.soc.service;

import com.soc.model.DetectionRule;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.logging.Logger;

/**
 * Manages detection rules for the alert engine.
 * Pre-loaded with 3 educational default rules on startup.
 * Supports adding custom rules via the API.
 */
@Service
public class RuleService {

    private static final Logger log = Logger.getLogger(RuleService.class.getName());

    /** Thread-safe rule store: ruleId → DetectionRule */
    private final Map<String, DetectionRule> ruleStore = new ConcurrentHashMap<>();

    public RuleService() {
        loadDefaultRules();
    }

    // ── Default Educational Rules ────────────────────────────────────
    private void loadDefaultRules() {
        addRule(new DetectionRule(
            "rule-001",
            "Repeated Failed Login",
            "Detects repeated authentication failures which may indicate " +
            "a brute-force attack or compromised credentials.",
            "LOGIN_FAILED",
            3,
            "HIGH"
        ));

        addRule(new DetectionRule(
            "rule-002",
            "Authentication Spike",
            "Detects a high volume of authentication failures indicating " +
            "an automated attack or credential stuffing.",
            "LOGIN_FAILED",
            10,
            "CRITICAL"
        ));

        addRule(new DetectionRule(
            "rule-003",
            "High Error Volume",
            "Detects an abnormally high number of system errors that may " +
            "indicate system instability, misconfiguration, or an attack.",
            "ERROR",
            20,
            "MEDIUM"
        ));

        log.info("Loaded " + ruleStore.size() + " default detection rules.");
    }

    // ── CRUD Operations ───────────────────────────────────────────────
    /** Save or update a rule. Generates an ID if not present. */
    public DetectionRule addRule(DetectionRule rule) {
        if (rule.getRuleId() == null || rule.getRuleId().isBlank()) {
            rule.setRuleId("rule-" + UUID.randomUUID().toString().substring(0, 8));
        }
        ruleStore.put(rule.getRuleId(), rule);
        log.info("Rule added/updated: " + rule.getRuleId() + " — " + rule.getName());
        return rule;
    }

    /** Return all rules as an unmodifiable list. */
    public List<DetectionRule> getAllRules() {
        return Collections.unmodifiableList(new ArrayList<>(ruleStore.values()));
    }

    /** Find rule by ID. */
    public Optional<DetectionRule> getRuleById(String ruleId) {
        return Optional.ofNullable(ruleStore.get(ruleId));
    }

    /** Delete a rule by ID. Returns true if it existed. */
    public boolean deleteRule(String ruleId) {
        return ruleStore.remove(ruleId) != null;
    }
}
