package com.hsbc.portfolio.controller;

import com.hsbc.portfolio.dto.StockDTO;
import com.hsbc.portfolio.service.StockRefreshService;
import com.hsbc.portfolio.service.StockService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/stocks")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class StockController {

    private final StockService stockService;
    private final StockRefreshService stockRefreshService;

    @GetMapping
    public ResponseEntity<List<StockDTO>> getAll(@RequestParam(required = false) String exchange) {
        List<StockDTO> list = exchange != null && !exchange.isBlank()
                ? stockService.getStocksByExchange(exchange)
                : stockService.getAllStocks();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{symbol}")
    public ResponseEntity<StockDTO> getBySymbol(@PathVariable String symbol) {
        StockDTO dto = stockService.getBySymbol(symbol);
        return dto != null ? ResponseEntity.ok(dto) : ResponseEntity.notFound().build();
    }

    /**
     * Refresh stock prices from Alpha Vantage (real-time).
     * Optional: ?symbols=RELIANCE,TCS,INFY to refresh only those (saves API calls).
     * Free tier: ~25 requests/day — use sparingly.
     */
    @PostMapping("/refresh")
    public ResponseEntity<StockRefreshService.RefreshResult> refreshPrices(
            @RequestParam(required = false) List<String> symbols) {
        List<String> expanded = symbols != null ? symbols.stream()
                .flatMap(s -> java.util.Arrays.stream(s.split(",")))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .distinct()
                .toList() : null;
        return ResponseEntity.ok(stockRefreshService.refreshPrices(expanded));
    }
}
