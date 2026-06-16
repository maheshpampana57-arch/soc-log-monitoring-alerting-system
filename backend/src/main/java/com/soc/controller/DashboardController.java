package com.soc.controller;

import com.soc.model.DashboardSummary;
import com.soc.model.LogEvent;
import com.soc.service.EventStore;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * REST controller for dashboard aggregated metrics.
 * GET /dashboard/summary
 */
@RestController
@RequestMapping("/dashboard")
public class DashboardController {

    private final EventStore eventStore;

    public DashboardController(EventStore eventStore) {
        this.eventStore = eventStore;
    }

    /**
     * GET /dashboard/summary
     * Aggregates live counts from the EventStore.
     */
    @GetMapping("/summary")
    public ResponseEntity<DashboardSummary> getSummary() {
        DashboardSummary summary = new DashboardSummary();

        summary.setTotalLogs(eventStore.getEventCount());
        summary.setTotalAlerts(eventStore.getAlertCount());

        // Severity breakdown
        long critical = 0, high = 0, medium = 0, low = 0, info = 0;
        for (LogEvent e : eventStore.getEvents()) {
            switch (e.getSeverity() != null ? e.getSeverity() : "INFO") {
                case "CRITICAL" -> critical++;
                case "HIGH"     -> high++;
                case "MEDIUM"   -> medium++;
                case "LOW"      -> low++;
                default         -> info++;
            }
        }

        summary.setCriticalEvents(critical);
        summary.setHighEvents(high);
        summary.setMediumEvents(medium);
        summary.setLowEvents(low);
        summary.setInfoEvents(info);
        summary.setWarnings(high + medium);

        // Active sources = distinct source values
        long sources = eventStore.getEvents().stream()
            .map(LogEvent::getSource)
            .filter(s -> s != null && !s.isBlank())
            .distinct()
            .count();
        summary.setActiveSources(eventStore.getEventCount() > 0 ? Math.max(sources, 1) : 0);

        return ResponseEntity.ok(summary);
    }
}
