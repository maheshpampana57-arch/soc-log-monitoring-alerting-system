package com.soc.model;

import com.fasterxml.jackson.annotation.JsonFormat;
import java.time.LocalDateTime;

/**
 * Represents a single normalized security log event.
 */
public class LogEvent {

    private String id;
    private String rawLine;
    private String timestamp;
    private String eventType;
    private String user;
    private String source;
    private String severity;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime processedAt;

    // ── Constructors ──────────────────────────────────────────────
    public LogEvent() {
        this.processedAt = LocalDateTime.now();
    }

    public LogEvent(String id, String rawLine, String timestamp,
                    String eventType, String user, String severity) {
        this();
        this.id        = id;
        this.rawLine   = rawLine;
        this.timestamp = timestamp;
        this.eventType = eventType;
        this.user      = user;
        this.severity  = severity;
        this.source    = "file-upload";
    }

    // ── Getters & Setters ─────────────────────────────────────────
    public String getId()          { return id; }
    public void   setId(String v)  { this.id = v; }

    public String getRawLine()          { return rawLine; }
    public void   setRawLine(String v)  { this.rawLine = v; }

    public String getTimestamp()          { return timestamp; }
    public void   setTimestamp(String v)  { this.timestamp = v; }

    public String getEventType()          { return eventType; }
    public void   setEventType(String v)  { this.eventType = v; }

    public String getUser()          { return user; }
    public void   setUser(String v)  { this.user = v; }

    public String getSource()          { return source; }
    public void   setSource(String v)  { this.source = v; }

    public String getSeverity()          { return severity; }
    public void   setSeverity(String v)  { this.severity = v; }

    public LocalDateTime getProcessedAt()             { return processedAt; }
    public void          setProcessedAt(LocalDateTime v) { this.processedAt = v; }

    @Override
    public String toString() {
        return "LogEvent{id='" + id + "', eventType='" + eventType +
               "', user='" + user + "', severity='" + severity + "'}";
    }
}
