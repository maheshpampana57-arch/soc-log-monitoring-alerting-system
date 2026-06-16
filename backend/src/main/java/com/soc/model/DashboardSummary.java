package com.soc.model;

/**
 * Aggregated dashboard summary metrics returned by GET /dashboard/summary.
 */
public class DashboardSummary {

    private long totalLogs;
    private long totalAlerts;
    private long criticalEvents;
    private long warnings;
    private long activeSources;
    private long highEvents;
    private long mediumEvents;
    private long lowEvents;
    private long infoEvents;

    // ── Constructors ──────────────────────────────────────────────
    public DashboardSummary() {}

    // ── Getters & Setters ─────────────────────────────────────────
    public long getTotalLogs()             { return totalLogs; }
    public void setTotalLogs(long v)       { this.totalLogs = v; }

    public long getTotalAlerts()           { return totalAlerts; }
    public void setTotalAlerts(long v)     { this.totalAlerts = v; }

    public long getCriticalEvents()        { return criticalEvents; }
    public void setCriticalEvents(long v)  { this.criticalEvents = v; }

    public long getWarnings()              { return warnings; }
    public void setWarnings(long v)        { this.warnings = v; }

    public long getActiveSources()         { return activeSources; }
    public void setActiveSources(long v)   { this.activeSources = v; }

    public long getHighEvents()            { return highEvents; }
    public void setHighEvents(long v)      { this.highEvents = v; }

    public long getMediumEvents()          { return mediumEvents; }
    public void setMediumEvents(long v)    { this.mediumEvents = v; }

    public long getLowEvents()             { return lowEvents; }
    public void setLowEvents(long v)       { this.lowEvents = v; }

    public long getInfoEvents()            { return infoEvents; }
    public void setInfoEvents(long v)      { this.infoEvents = v; }
}
