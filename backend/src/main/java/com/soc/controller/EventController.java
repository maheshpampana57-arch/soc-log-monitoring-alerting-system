package com.soc.controller;

import com.soc.model.LogEvent;
import com.soc.service.EventStore;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

/**
 * REST controller for processed log events.
 * GET    /events           — All events (filterable)
 * GET    /events/{id}      — Single event
 * DELETE /events/clear     — Clear all data (testing only)
 */
@RestController
@RequestMapping("/events")
public class EventController {

    private final EventStore eventStore;

    public EventController(EventStore eventStore) {
        this.eventStore = eventStore;
    }

    /**
     * GET /events
     * Optional query params: severity, eventType, user, limit (default 1000)
     */
    @GetMapping
    public ResponseEntity<List<LogEvent>> getEvents(
            @RequestParam(required = false) String severity,
            @RequestParam(required = false) String eventType,
            @RequestParam(required = false) String user,
            @RequestParam(defaultValue = "1000") int limit) {

        List<LogEvent> result = eventStore.getEvents().stream()
            .filter(e -> severity  == null || severity.equalsIgnoreCase(e.getSeverity()))
            .filter(e -> eventType == null || eventType.equalsIgnoreCase(e.getEventType()))
            .filter(e -> user      == null || user.equalsIgnoreCase(e.getUser()))
            .limit(limit)
            .collect(Collectors.toList());

        return ResponseEntity.ok(result);
    }

    /** GET /events/{id} */
    @GetMapping("/{id}")
    public ResponseEntity<LogEvent> getEventById(@PathVariable String id) {
        return eventStore.getEvents().stream()
            .filter(e -> id.equals(e.getId()))
            .findFirst()
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    /**
     * DELETE /events/clear
     * Wipes all in-memory events and alerts. Useful for test resets.
     */
    @DeleteMapping("/clear")
    public ResponseEntity<Void> clearAll() {
        eventStore.clearAll();
        return ResponseEntity.noContent().build();
    }
}
