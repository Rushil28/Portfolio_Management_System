package com.hsbc.portfolio.service;

import com.hsbc.portfolio.dto.PortfolioDiversificationDTO;
import com.hsbc.portfolio.entity.Portfolio;
import com.hsbc.portfolio.entity.PortfolioHolding;
import com.hsbc.portfolio.entity.Stock;
import com.hsbc.portfolio.repository.PortfolioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PortfolioService {

    private final PortfolioRepository portfolioRepository;
    private final StockService stockService;

    public Portfolio getOrCreateDefault(String userId) {
        return portfolioRepository.findByUserId(userId).stream()
                .findFirst()
                .orElseGet(() -> {
                    Portfolio p = Portfolio.builder()
                            .userId(userId)
                            .name("My Portfolio")
                            .createdAt(java.time.LocalDateTime.now())
                            .updatedAt(java.time.LocalDateTime.now())
                            .build();
                    return portfolioRepository.save(p);
                });
    }

    public List<PortfolioHolding> getHoldings(Long portfolioId) {
        Portfolio p = portfolioRepository.findById(portfolioId).orElse(null);
        return p != null ? p.getHoldings() : Collections.emptyList();
    }

    public PortfolioDiversificationDTO getDiversification(Long portfolioId) {
        List<PortfolioHolding> holdings = getHoldings(portfolioId);
        if (holdings.isEmpty()) {
            return PortfolioDiversificationDTO.builder()
                    .diversificationScore(0.0)
                    .sectorAllocation(Collections.emptyMap())
                    .exchangeAllocation(Collections.emptyMap())
                    .suggestions(List.of("Add stocks to see diversification.", "Aim for 5+ sectors and both BSE/NSE."))
                    .build();
        }

        BigDecimal totalValue = holdings.stream()
                .map(h -> h.getCurrentValue() != null ? h.getCurrentValue() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Double> sectorAlloc = new HashMap<>();
        Map<String, Double> exchangeAlloc = new HashMap<>();

        for (PortfolioHolding h : holdings) {
            Stock s = h.getStock();
            BigDecimal val = h.getCurrentValue() != null ? h.getCurrentValue() : BigDecimal.ZERO;
            double pct = totalValue.doubleValue() > 0 ? val.doubleValue() / totalValue.doubleValue() * 100 : 0;
            String sector = s.getSector() != null ? s.getSector() : "Other";
            String exchange = s.getExchange() != null ? s.getExchange() : "NSE";
            sectorAlloc.merge(sector, pct, Double::sum);
            exchangeAlloc.merge(exchange, pct, Double::sum);
        }

        int sectorCount = sectorAlloc.size();
        int exchangeCount = exchangeAlloc.size();
        double maxSectorPct = sectorAlloc.values().stream().max(Double::compare).orElse(0.0);
        double divScore = Math.min(100, sectorCount * 12 + (maxSectorPct < 50 ? 20 : 0) + exchangeCount * 10);

        List<String> suggestions = new ArrayList<>();
        if (sectorCount < 3) suggestions.add("Add stocks from more sectors (aim for 3–5) to reduce sector risk.");
        if (maxSectorPct > 60) suggestions.add("Reduce concentration in your largest sector.");
        if (exchangeCount < 2) suggestions.add("Consider adding stocks from both BSE and NSE for diversification.");

        return PortfolioDiversificationDTO.builder()
                .diversificationScore(divScore)
                .sectorAllocation(sectorAlloc)
                .exchangeAllocation(exchangeAlloc)
                .suggestions(suggestions)
                .build();
    }
}
