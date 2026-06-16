package com.soc.model;

/**
 * Represents a detection rule used by the AlertEngineService.
 * Rules are compared against processed events to generate alerts.
 */
public class DetectionRule {

    private String ruleId;
    private String name;
    private String description;
    private String eventType;      // e.g. "LOGIN_FAILED", "ERROR"
    private int    threshold;      // trigger count
    private String alertSeverity;  // CRITICAL / HIGH / MEDIUM / LOW
    private boolean enabled;

    // ── Constructors ──────────────────────────────────────────────
    public DetectionRule() {
        this.enabled = true;
    }

    public DetectionRule(String ruleId, String name, String description,
                         String eventType, int threshold, String alertSeverity) {
        this();
        this.ruleId        = ruleId;
        this.name          = name;
        this.description   = description;
        this.eventType     = eventType;
        this.threshold     = threshold;
        this.alertSeverity = alertSeverity;
    }

    // ── Getters & Setters ─────────────────────────────────────────
    public String getRuleId()          { return ruleId; }
    public void   setRuleId(String v)  { this.ruleId = v; }

    public String getName()          { return name; }
    public void   setName(String v)  { this.name = v; }

    public String getDescription()          { return description; }
    public void   setDescription(String v)  { this.description = v; }

    public String getEventType()          { return eventType; }
    public void   setEventType(String v)  { this.eventType = v; }

    public int  getThreshold()       { return threshold; }
    public void setThreshold(int v)  { this.threshold = v; }

    public String getAlertSeverity()          { return alertSeverity; }
    public void   setAlertSeverity(String v)  { this.alertSeverity = v; }

    public boolean isEnabled()           { return enabled; }
    public void    setEnabled(boolean v) { this.enabled = v; }

    @Override
    public String toString() {
        return "DetectionRule{ruleId='" + ruleId + "', name='" + name +
               "', threshold=" + threshold + ", severity='" + alertSeverity + "'}";
    }
}
