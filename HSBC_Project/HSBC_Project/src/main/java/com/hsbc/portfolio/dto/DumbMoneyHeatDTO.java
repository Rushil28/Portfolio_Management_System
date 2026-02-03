package com.hsbc.portfolio.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DumbMoneyHeatDTO {
    private Long stockId;
    private String symbol;
    private String name;
    private String sector;
    private String exchange;
    private Double heatScore;   // 0-100, higher = more emotional money
    private String heatLevel;   // OVERHEATED, WARM, NEUTRAL, COOL
    private Double retailFlowScore;
    private Double buzzScore;
}
