package com.hsbc.portfolio.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

/**
 * Tracks "Dumb Money" / Emotional Money flow.
 * High retail inflow + social buzz = overheated stock (likely to correct).
 */
@Entity
@Table(name = "dumb_money_metrics")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DumbMoneyMetric {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "stock_id", nullable = false)
    private Stock stock;

    private LocalDate date;

    /** Retail net buy volume (simulated: higher = more FOMO) 0-100 */
    private Double retailFlowScore;

    /** Social/media buzz score 0-100 */
    private Double buzzScore;

    /** Combined heat: higher = more "dumb money" = higher crash risk */
    private Double heatScore;

    /** Interpretation: OVERHEATED, WARM, NEUTRAL, COOL */
    private String heatLevel;
}
