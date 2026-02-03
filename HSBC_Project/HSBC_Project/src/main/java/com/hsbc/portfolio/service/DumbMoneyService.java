package com.hsbc.portfolio.service;

import com.hsbc.portfolio.dto.DumbMoneyHeatDTO;
import com.hsbc.portfolio.entity.DumbMoneyMetric;
import com.hsbc.portfolio.entity.Stock;
import com.hsbc.portfolio.repository.DumbMoneyMetricRepository;
import com.hsbc.portfolio.repository.StockRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Dumb Money = Emotional Money (FOMO-driven retail flow).
 * High heat = stock is overheated, higher crash risk.
 */
@Service
@RequiredArgsConstructor
public class DumbMoneyService {

    private final DumbMoneyMetricRepository dumbMoneyMetricRepository;
    private final StockRepository stockRepository;

    public List<DumbMoneyHeatDTO> getHeatMap(LocalDate date) {
        if (date == null) date = LocalDate.now();
        List<DumbMoneyMetric> metrics = dumbMoneyMetricRepository.findByDate(date);
        return metrics.stream()
                .map(this::toDTO)
                .sorted(Comparator.comparing(DumbMoneyHeatDTO::getHeatScore).reversed())
                .collect(Collectors.toList());
    }

    public List<DumbMoneyHeatDTO> getHeatMapToday() {
        return getHeatMap(LocalDate.now());
    }

    /** For recommendation engine: stockId -> heat score */
    public Map<Long, Double> getHeatScoresByStock() {
        List<DumbMoneyMetric> metrics = dumbMoneyMetricRepository.findByDate(LocalDate.now());
        return metrics.stream()
                .collect(Collectors.toMap(m -> m.getStock().getId(), DumbMoneyMetric::getHeatScore, (a, b) -> b));
    }

    private DumbMoneyHeatDTO toDTO(DumbMoneyMetric m) {
        Stock s = m.getStock();
        return DumbMoneyHeatDTO.builder()
                .stockId(s.getId())
                .symbol(s.getSymbol())
                .name(s.getName())
                .sector(s.getSector())
                .exchange(s.getExchange())
                .heatScore(m.getHeatScore())
                .heatLevel(m.getHeatLevel())
                .retailFlowScore(m.getRetailFlowScore())
                .buzzScore(m.getBuzzScore())
                .build();
    }
}
