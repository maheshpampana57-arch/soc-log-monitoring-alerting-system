package com.soc.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.soc.model.Alert;
import com.soc.model.LogEvent;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.logging.Logger;

/**
 * Handles communication with Elasticsearch for storing events and alerts.
 *
 * Gracefully degrades — if Elasticsearch is unavailable, operations are
 * logged and skipped without failing the application.
 */
@Service
public class ElasticsearchService {

    private static final Logger log = Logger.getLogger(ElasticsearchService.class.getName());

    private static final String EVENTS_INDEX = "soc-events";
    private static final String ALERTS_INDEX = "soc-alerts";

    @Value("${elasticsearch.url:http://elasticsearch:9200}")
    private String esUrl;

    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    public ElasticsearchService() {
        this.httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();
        this.objectMapper = new ObjectMapper();
    }

    /**
     * Index a single LogEvent into the soc-events index.
     */
    public void indexEvent(LogEvent event) {
        try {
            String body = objectMapper.writeValueAsString(event);
            String url  = String.format("%s/%s/_doc/%s", esUrl, EVENTS_INDEX, event.getId());
            sendPut(url, body);
        } catch (Exception e) {
            log.warning("Failed to index event to Elasticsearch: " + e.getMessage());
        }
    }

    /**
     * Index a single Alert into the soc-alerts index.
     */
    public void indexAlert(Alert alert) {
        try {
            String body = objectMapper.writeValueAsString(alert);
            String url  = String.format("%s/%s/_doc/%s", esUrl, ALERTS_INDEX, alert.getAlertId());
            sendPut(url, body);
        } catch (Exception e) {
            log.warning("Failed to index alert to Elasticsearch: " + e.getMessage());
        }
    }

    /**
     * Check if Elasticsearch is reachable.
     *
     * @return true if ES responds with HTTP 200
     */
    public boolean isHealthy() {
        try {
            HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(esUrl + "/_cluster/health"))
                .timeout(Duration.ofSeconds(3))
                .GET()
                .build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            return res.statusCode() == 200;
        } catch (Exception e) {
            return false;
        }
    }

    // ── Internal HTTP Helpers ────────────────────────────────────────
    private void sendPut(String url, String jsonBody) {
        try {
            HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(5))
                .header("Content-Type", "application/json")
                .PUT(HttpRequest.BodyPublishers.ofString(jsonBody))
                .build();

            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());

            if (res.statusCode() >= 400) {
                log.warning("Elasticsearch PUT returned " + res.statusCode() +
                            " for URL: " + url);
            }
        } catch (Exception e) {
            log.warning("Elasticsearch PUT failed: " + e.getMessage());
        }
    }
}
