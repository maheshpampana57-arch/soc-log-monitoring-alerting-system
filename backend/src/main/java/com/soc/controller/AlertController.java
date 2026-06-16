package com.soc.controller;

import com.soc.model.Alert;
import com.soc.service.EventStore;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST controller for security alerts.
 * GET  /alerts            — All alerts
 * GET  /alerts/{id}       — Single alert by ID
 * PATCH /alerts/{id}/status — Update alert status
 */
@RestController
@RequestMapping("/alerts")
public class AlertController {

    private final EventStore eventStore;

    public AlertController(EventStore eventStore) {
        this.eventStore = eventStore;
    }

    /** GET /alerts */
    @GetMapping
    public ResponseEntity<List<Alert>> getAlerts() {
        return ResponseEntity.ok(eventStore.getAlerts());
    }

    /** GET /alerts/{alertId} */
    @GetMapping("/{alertId}")
    public ResponseEntity<Alert> getAlertById(@PathVariable String alertId) {
        return eventStore.getAlerts().stream()
            .filter(a -> alertId.equals(a.getAlertId()))
            .findFirst()
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    /**
     * PATCH /alerts/{alertId}/status?status=ACKNOWLEDGED
     * Transitions alert status: NEW → ACKNOWLEDGED → RESOLVED
     */
    @PatchMapping("/{alertId}/status")
    public ResponseEntity<Alert> updateAlertStatus(
            @PathVariable String alertId,
            @RequestParam String status) {

        if (!List.of("NEW", "ACKNOWLEDGED", "RESOLVED").contains(status.toUpperCase())) {
            return ResponseEntity.badRequest().build();
        }

        return eventStore.getAlerts().stream()
            .filter(a -> alertId.equals(a.getAlertId()))
            .findFirst()
            .map(a -> {
                a.setStatus(status.toUpperCase());
                return ResponseEntity.ok(a);
            })
            .orElse(ResponseEntity.notFound().build());
    }
}
