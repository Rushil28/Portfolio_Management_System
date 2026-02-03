package com.hsbc.portfolio.controller;

import com.hsbc.portfolio.dto.DumbMoneyHeatDTO;
import com.hsbc.portfolio.service.DumbMoneyService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/dumb-money")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class DumbMoneyController {

    private final DumbMoneyService dumbMoneyService;

    @GetMapping("/heat-map")
    public ResponseEntity<List<DumbMoneyHeatDTO>> getHeatMap(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        List<DumbMoneyHeatDTO> list = date != null
                ? dumbMoneyService.getHeatMap(date)
                : dumbMoneyService.getHeatMapToday();
        return ResponseEntity.ok(list);
    }
}
