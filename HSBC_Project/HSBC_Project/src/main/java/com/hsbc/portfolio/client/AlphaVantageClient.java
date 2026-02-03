package com.hsbc.portfolio.client;

import com.hsbc.portfolio.config.AlphaVantageConfig;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.util.Map;

/**
 * Fetches real-time quote from Alpha Vantage GLOBAL_QUOTE.
 * Indian symbols: use SYMBOL.BSE or SYMBOL.NSE (e.g. RELIANCE.BSE, TCS.NSE).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AlphaVantageClient {

    private static final String FUNCTION = "GLOBAL_QUOTE";

    private final RestTemplate restTemplate;
    private final AlphaVantageConfig config;

    /**
     * Fetch quote for Alpha Vantage symbol (e.g. IBM, RELIANCE.BSE, TCS.NSE).
     */
    @SuppressWarnings("unchecked")
    public QuoteResult fetchQuote(String alphaVantageSymbol) {
        String apiKey = config.getApiKey();
        if (apiKey == null || apiKey.isBlank()) {
            log.warn("Alpha Vantage API key not set. Set alpha.vantage.api-key or ALPHA_VANTAGE_API_KEY.");
            return null;
        }
        String url = config.getBaseUrl() + "?function=" + FUNCTION + "&symbol=" + alphaVantageSymbol + "&apikey=" + apiKey;
        try {
            Map<String, Object> response = restTemplate.getForObject(url, Map.class);
            if (response == null) return null;
            if (response.containsKey("Error Message")) {
                log.warn("Alpha Vantage error for {}: {}", alphaVantageSymbol, response.get("Error Message"));
                return null;
            }
            if (response.containsKey("Information")) {
                log.debug("Alpha Vantage info: {}", response.get("Information"));
                return null;
            }
            Object globalQuote = response.get("Global Quote");
            if (!(globalQuote instanceof Map)) return null;
            Map<String, String> quote = (Map<String, String>) globalQuote;
            return mapToQuoteResult(quote);
        } catch (Exception e) {
            log.warn("Alpha Vantage request failed for {}: {}", alphaVantageSymbol, e.getMessage());
            return null;
        }
    }

    private QuoteResult mapToQuoteResult(Map<String, String> q) {
        String priceStr = q.get("05. price");
        String prevCloseStr = q.get("08. previous close");
        String changePctStr = q.get("10. change percent");
        String volStr = q.get("06. volume");
        if (priceStr == null || priceStr.isBlank()) return null;
        BigDecimal price = parseDecimal(priceStr);
        BigDecimal previousClose = parseDecimal(prevCloseStr);
        Double changePercent = null;
        if (changePctStr != null && !changePctStr.isBlank()) {
            changePercent = parseChangePercent(changePctStr);
        }
        Long volume = null;
        if (volStr != null && !volStr.isBlank()) {
            try {
                volume = Long.parseLong(volStr.trim());
            } catch (NumberFormatException ignored) {}
        }
        return QuoteResult.builder()
                .price(price)
                .previousClose(previousClose != null ? previousClose : price)
                .changePercent(changePercent)
                .volume(volume)
                .build();
    }

    private static BigDecimal parseDecimal(String s) {
        if (s == null || s.isBlank()) return null;
        try {
            return new BigDecimal(s.trim().replace(",", ""));
        } catch (Exception e) {
            return null;
        }
    }

    private static Double parseChangePercent(String s) {
        if (s == null || s.isBlank()) return null;
        try {
            return Double.parseDouble(s.trim().replace("%", "").trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    /**
     * Convert our DB symbol + exchange to Alpha Vantage symbol.
     * Alpha Vantage India: RELIANCE.BSE, TCS.NSE (doc examples).
     */
    public static String toAlphaVantageSymbol(String symbol, String exchange) {
        if (symbol == null || symbol.isBlank()) return null;
        if ("BSE".equalsIgnoreCase(exchange)) return symbol.toUpperCase() + ".BSE";
        if ("NSE".equalsIgnoreCase(exchange)) return symbol.toUpperCase() + ".NSE";
        return symbol.toUpperCase();
    }

    @lombok.Builder
    @lombok.Getter
    public static class QuoteResult {
        private final BigDecimal price;
        private final BigDecimal previousClose;
        private final Double changePercent;
        private final Long volume;
    }
}
