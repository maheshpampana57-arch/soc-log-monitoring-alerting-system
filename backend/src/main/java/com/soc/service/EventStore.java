package com.soc.service;

import com.soc.model.Alert;
import com.soc.model.LogEvent;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Thread-safe in-memory store for events and alerts.
 * Acts as a singleton Spring bean, replacing static fields.
 */
@Service
public class EventStore {

    private final List<LogEvent> events = new CopyOnWriteArrayList<>();
    private final List<Alert>   alerts = new CopyOnWriteArrayList<>();

    // ── Events ────────────────────────────────────────────────────
    public void addEvent(LogEvent event)          { events.add(event); }
    public void addAllEvents(List<LogEvent> list) { events.addAll(list); }

    public List<LogEvent> getEvents()             { return Collections.unmodifiableList(events); }
    public int            getEventCount()         { return events.size(); }

    public void clearEvents() { events.clear(); }

    // ── Alerts ────────────────────────────────────────────────────
    public void addAlert(Alert alert)           { alerts.add(alert); }
    public void addAllAlerts(List<Alert> list)  { alerts.addAll(list); }

    public List<Alert> getAlerts()              { return Collections.unmodifiableList(alerts); }
    public int         getAlertCount()          { return alerts.size(); }

    public void clearAlerts() { alerts.clear(); }

    // ── Combined clear ────────────────────────────────────────────
    public void clearAll() {
        events.clear();
        alerts.clear();
    }
}
