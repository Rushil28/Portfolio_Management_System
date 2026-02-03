# Stock Market Portfolio Management System

BSE & NSE portfolio manager with **stock recommendations** (Buy/Sell/Hold), **portfolio diversification** insights, and a **Dumb Money Heat Map** showing where emotional/FOMO-driven money is flowing.

## Tech Stack

- **Backend:** Java 17, Spring Boot 3.2
- **Database:** MySQL
- **Frontend:** HTML, CSS, JavaScript (Groww-inspired UI), Chart.js for graphs

## Features

- **Recommendations:** BUY / SELL / HOLD based on momentum, PE, and dumb money flow (avoid overheated names).
- **Diversification:** Sector and exchange (BSE/NSE) allocation with tips to improve diversification.
- **Dumb Money Heat Map:** Shows which stocks have high “emotional money” flow (retail + buzz). Higher heat = higher crash risk; use it to avoid FOMO traps.

## Prerequisites

- JDK 17+
- Maven
- MySQL (e.g. root/root or set `spring.datasource.*` in `application.properties`)

## Setup

1. **MySQL:** Create a database (optional — app can create `portfolio_db` if allowed):

   ```sql
   CREATE DATABASE IF NOT EXISTS portfolio_db;
   ```

2. **Configure DB** in `src/main/resources/application.properties`:

   ```properties
   spring.datasource.url=jdbc:mysql://localhost:3306/portfolio_db?createDatabaseIfNotExist=true&...
   spring.datasource.username=root
   spring.datasource.password=your_password
   ```

3. **Alpha Vantage (real-time stock updates):**
   - Get a free API key at [Alpha Vantage](https://www.alphavantage.co/support/#api-key).
   - Set it in `application.properties`: `alpha.vantage.api-key=YOUR_KEY`  
     or as env: `ALPHA_VANTAGE_API_KEY=YOUR_KEY`.
   - Free tier: ~25 requests/day. Use the **Refresh prices** button on the Stocks page sparingly, or pass `?symbols=RELIANCE,TCS` to refresh only selected symbols.

4. **Run the app:**

   ```bash
   mvn spring-boot:run
   ```

5. **Open in browser:**  
   http://localhost:8080  

   Sample BSE/NSE stocks and dumb money metrics are seeded on first run.

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/stocks` | All stocks (optional `?exchange=NSE` or `BSE`) |
| `GET /api/stocks/{symbol}` | Stock by symbol |
| `POST /api/stocks/refresh` | Refresh prices from Alpha Vantage (optional `?symbols=RELIANCE,TCS`) |
| `GET /api/recommendations` | All recommendations |
| `GET /api/recommendations/buy` | Buy recommendations |
| `GET /api/recommendations/sell` | Sell recommendations |
| `GET /api/dumb-money/heat-map` | Dumb Money heat map (optional `?date=yyyy-MM-dd`) |
| `GET /api/portfolio/diversification` | Diversification score and allocation |
| `GET /api/portfolio/holdings` | Portfolio holdings |

## Project Structure

```
src/main/java/com/hsbc/portfolio/
├── PortfolioApplication.java
├── config/WebConfig.java
├── controller/ (Stock, Recommendation, DumbMoney, Portfolio)
├── dto/
├── entity/ (Stock, Portfolio, PortfolioHolding, DumbMoneyMetric)
├── repository/
└── service/ (Stock, Recommendation, DumbMoney, Portfolio, DataInit)
src/main/resources/
├── application.properties
└── static/
    ├── index.html
    ├── css/styles.css
    └── js/app.js
```

## Dumb Money Concept

*Dumb Money* here means **emotional money**: people buying because a stock is trending or due to FOMO. When many rush in together, the stock often becomes overheated and can correct. The heat map helps you see where that flow is concentrated so you can avoid chasing and consider trimming overheated names.
