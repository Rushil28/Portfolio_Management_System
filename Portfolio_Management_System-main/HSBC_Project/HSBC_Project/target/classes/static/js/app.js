const API = '/api';

let allStocks = [];
let allRecommendations = [];
let heatMapData = [];
let diversificationData = null;

// Navigation
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const target = link.getAttribute('href').slice(1);
        document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        document.getElementById(target).classList.add('active');
        link.classList.add('active');
    });
});

// Fetch helpers
async function get(url) {
    const res = await fetch(API + url);
    if (!res.ok) throw new Error(res.statusText);
    return res.json();
}

// Load dashboard
async function loadDashboard() {
    try {
        const [stocks, recs, div] = await Promise.all([
            get('/stocks'),
            get('/recommendations?limit=50'),
            get('/portfolio/diversification')
        ]);
        allStocks = stocks;
        allRecommendations = recs;
        diversificationData = div;

        document.getElementById('totalStocks').textContent = stocks.length;
        document.getElementById('buyCount').textContent = recs.filter(r => r.action === 'BUY').length;
        document.getElementById('sellCount').textContent = recs.filter(r => r.action === 'SELL').length;
        document.getElementById('divScore').textContent = div.diversificationScore != null
            ? Math.round(div.diversificationScore) + '%'
            : '—';

        const buyCount = recs.filter(r => r.action === 'BUY').length;
        const sellCount = recs.filter(r => r.action === 'SELL').length;
        const holdCount = recs.filter(r => r.action === 'HOLD').length;

        const ctxRec = document.getElementById('chartRecommendations');
        if (ctxRec && window.Chart) {
            new Chart(ctxRec, {
                type: 'doughnut',
                data: {
                    labels: ['Buy', 'Sell', 'Hold'],
                    datasets: [{
                        data: [buyCount, sellCount, holdCount],
                        backgroundColor: ['#059669', '#dc2626', '#6b7280']
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: { legend: { position: 'bottom' } }
                }
            });
        }

        const nseCount = stocks.filter(s => s.exchange === 'NSE').length;
        const bseCount = stocks.filter(s => s.exchange === 'BSE').length;
        const ctxEx = document.getElementById('chartExchange');
        if (ctxEx && window.Chart) {
            new Chart(ctxEx, {
                type: 'pie',
                data: {
                    labels: ['NSE', 'BSE'],
                    datasets: [{
                        data: [nseCount, bseCount],
                        backgroundColor: ['#00d09c', '#00b386']
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: { legend: { position: 'bottom' } }
                }
            });
        }
    } catch (e) {
        console.error('Dashboard load error:', e);
    }
}

// Load stocks table
async function loadStocks(exchange) {
    try {
        const url = exchange ? `/stocks?exchange=${encodeURIComponent(exchange)}` : '/stocks';
        const stocks = await get(url);
        allStocks = stocks;
        renderStocksTable(stocks);
    } catch (e) {
        console.error('Stocks load error:', e);
    }
}

function renderStocksTable(stocks) {
    const tbody = document.getElementById('stocksTableBody');
    tbody.innerHTML = stocks.map(s => {
        const chg = s.changePercent != null ? s.changePercent : 0;
        const chgClass = chg >= 0 ? 'positive' : 'negative';
        const chgStr = (chg >= 0 ? '+' : '') + chg.toFixed(2) + '%';
        return `<tr>
            <td><strong>${escape(s.symbol)}</strong></td>
            <td>${escape(s.name || '—')}</td>
            <td>${escape(s.sector || '—')}</td>
            <td>${escape(s.exchange || '—')}</td>
            <td>₹${(s.currentPrice || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
            <td class="${chgClass}">${chgStr}</td>
            <td>${s.peRatio != null ? s.peRatio.toFixed(1) : '—'}</td>
        </tr>`;
    }).join('');
}

document.getElementById('exchangeFilter')?.addEventListener('change', (e) => {
    loadStocks(e.target.value || null);
});

// Refresh prices from Alpha Vantage
async function refreshPrices() {
    const btn = document.getElementById('refreshPricesBtn');
    const msgEl = document.getElementById('refreshMessage');
    if (!btn || !msgEl) return;
    btn.disabled = true;
    msgEl.textContent = 'Refreshing…';
    msgEl.className = 'refresh-msg';
    try {
        const res = await fetch(API + '/stocks/refresh', { method: 'POST' });
        const data = await res.json();
        if (data.message) {
            msgEl.textContent = data.message;
            msgEl.className = 'refresh-msg ' + (data.updated > 0 ? 'success' : data.failed > 0 ? 'error' : '');
        }
        await loadStocks(document.getElementById('exchangeFilter')?.value || null);
        await loadDashboard();
    } catch (e) {
        msgEl.textContent = 'Refresh failed: ' + e.message;
        msgEl.className = 'refresh-msg error';
    } finally {
        btn.disabled = false;
    }
}

document.getElementById('refreshPricesBtn')?.addEventListener('click', refreshPrices);

// Load recommendations
async function loadRecommendations(filter) {
    try {
        let url = '/recommendations?limit=30';
        if (filter === 'buy') url = '/recommendations/buy?limit=15';
        if (filter === 'sell') url = '/recommendations/sell?limit=15';
        const recs = await get(url);
        allRecommendations = recs;
        renderRecommendations(recs);
    } catch (e) {
        console.error('Recommendations load error:', e);
    }
}

function renderRecommendations(recs) {
    const grid = document.getElementById('recommendationsGrid');
    grid.innerHTML = recs.map(r => {
        const action = (r.action || 'HOLD').toLowerCase();
        const sym = r.stock ? r.stock.symbol : '—';
        const name = r.stock ? r.stock.name : '—';
        return `<div class="rec-card ${action}">
            <span class="symbol">${escape(sym)}</span>
            <span class="name">${escape(name)}</span>
            <span class="action ${action}">${r.action}</span>
            <p class="reason">${escape(r.reason || '')}</p>
            <span class="score">Confidence: ${(r.score || 0).toFixed(0)}%</span>
        </div>`;
    }).join('');
}

document.querySelectorAll('.tab-btn[data-rec]').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn[data-rec]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        loadRecommendations(btn.dataset.rec);
    });
});

// Enhanced Dumb Money Heat Map Functions

// Load heat map with real-time data
async function loadHeatMap() {
    try {
        const data = await get('/dumb-money/heat-map');
        heatMapData = data;
        updateHeatMapSummary(data);
        renderHeatMapGrid(data);
        renderHeatMapTable(data);
    } catch (e) {
        console.error('Heat map load error:', e);
    }
}

// Load heat map with forced real-time refresh
async function loadHeatMapRealtime() {
    const btn = document.getElementById('refreshHeatBtn');
    const msgEl = document.getElementById('heatRefreshMsg');
    if (!btn || !msgEl) return;
    
    btn.disabled = true;
    btn.textContent = '🔄 Fetching real-time data...';
    msgEl.textContent = 'Fetching fresh data from Alpha Vantage and AI...';
    msgEl.className = 'refresh-msg';
    
    try {
        // Use the realtime endpoint for fresh data
        const data = await get('/dumb-money/heat-map/realtime');
        heatMapData = data;
        updateHeatMapSummary(data);
        renderHeatMapGrid(data);
        renderHeatMapTable(data);
        
        msgEl.textContent = `Updated: ${data.length} stocks analyzed`;
        msgEl.className = 'refresh-msg success';
    } catch (e) {
        msgEl.textContent = 'Refresh failed: ' + e.message;
        msgEl.className = 'refresh-msg error';
    } finally {
        btn.disabled = false;
        btn.textContent = '🔄 Refresh Real-Time Data';
    }
}

// Update summary statistics
function updateHeatMapSummary(data) {
    const counts = {
        OVERHEATED: 0,
        WARM: 0,
        NEUTRAL: 0,
        COOL: 0
    };
    
    let totalScore = 0;
    data.forEach(d => {
        const level = d.heatLevel || 'NEUTRAL';
        if (counts[level] !== undefined) {
            counts[level]++;
        }
        totalScore += (d.heatScore || 0);
    });
    
    const avgScore = data.length > 0 ? (totalScore / data.length).toFixed(1) : '0';
    
    document.getElementById('overheatedCount').textContent = counts.OVERHEATED;
    document.getElementById('warmCount').textContent = counts.WARM;
    document.getElementById('neutralCount').textContent = counts.NEUTRAL;
    document.getElementById('coolCount').textContent = counts.COOL;
    document.getElementById('avgHeatScore').textContent = avgScore;
}

// Render heat map grid
function renderHeatMapGrid(data) {
    const container = document.getElementById('dumbMoneyHeatMap');
    const filter = document.getElementById('heatLevelFilter')?.value || '';
    
    let filteredData = data;
    if (filter) {
        filteredData = data.filter(d => d.heatLevel === filter);
    }
    
    container.innerHTML = filteredData.map(d => {
        const level = (d.heatLevel || 'NEUTRAL').toLowerCase().replace(' ', '');
        const cls = level === 'overheated' ? 'overheated' : level === 'warm' ? 'warm' : level === 'neutral' ? 'neutral' : 'cool';
        
        // Trend indicator
        const trendIcon = d.trend?.includes('UP') ? '↑' : d.trend?.includes('DOWN') ? '↓' : '→';
        const changeStr = d.changePercent != null 
            ? (d.changePercent >= 0 ? '+' : '') + d.changePercent.toFixed(2) + '%'
            : '—';
        
        return `<div class="heat-cell ${cls}" title="${d.symbol}: Heat ${d.heatScore?.toFixed(0) || 0} | Price: ₹${(d.currentPrice || 0).toLocaleString()} | ${changeStr}">
            <span class="symbol">${escape(d.symbol)}</span>
            <span class="heat">${(d.heatScore || 0).toFixed(0)}</span>
            <span class="trend">${trendIcon} ${changeStr}</span>
        </div>`;
    }).join('');
}

// Render detailed heat map table
function renderHeatMapTable(data) {
    const tbody = document.getElementById('heatMapTableBody');
    const filter = document.getElementById('heatLevelFilter')?.value || '';
    
    let filteredData = data;
    if (filter) {
        filteredData = data.filter(d => d.heatLevel === filter);
    }
    
    tbody.innerHTML = filteredData.map(d => {
        const level = (d.heatLevel || 'NEUTRAL').toLowerCase();
        const levelClass = level === 'overheated' ? 'red' : level === 'warm' ? 'orange' : level === 'neutral' ? '' : 'green';
        
        const change = d.changePercent != null ? d.changePercent : 0;
        const changeClass = change >= 0 ? 'positive' : 'negative';
        const changeStr = (change >= 0 ? '+' : '') + change.toFixed(2) + '%';
        
        const volume = d.volume != null ? d.volume : 0;
        const volumeStr = volume >= 1000000 
            ? (volume / 1000000).toFixed(1) + 'M'
            : volume >= 1000 
                ? (volume / 1000).toFixed(1) + 'K'
                : volume.toString();
        
        const sentiment = d.aiSentimentScore != null ? d.aiSentimentScore.toFixed(0) : '—';
        const sentimentClass = d.sentimentClassification?.toLowerCase() || '';
        
        // Trend
        const trend = d.trend?.replace('_', ' ') || '—';
        const trendClass = d.trend?.includes('UP') ? 'positive' : d.trend?.includes('DOWN') ? 'negative' : '';
        
        // AI reasoning
        const reasoning = d.aiReasoning || 'No analysis available';
        
        return `<tr>
            <td><strong>${escape(d.symbol)}</strong></td>
            <td>₹${(d.currentPrice || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
            <td class="${changeClass}">${changeStr}</td>
            <td>${volumeStr}</td>
            <td><strong>${(d.heatScore || 0).toFixed(1)}</strong></td>
            <td class="${levelClass}">${d.heatLevel || '—'}</td>
            <td>${sentiment} <small class="${sentimentClass}">(${d.sentimentClassification || '—'})</small></td>
            <td class="${trendClass}">${trend}</td>
            <td><small title="${escape(reasoning)}">${escape(reasoning.substring(0, 80))}${reasoning.length > 80 ? '...' : ''}</small></td>
        </tr>`;
    }).join('');
}

// Heat level filter handler
document.getElementById('heatLevelFilter')?.addEventListener('change', () => {
    renderHeatMapGrid(heatMapData);
    renderHeatMapTable(heatMapData);
});

// Refresh heat map button handler
document.getElementById('refreshHeatBtn')?.addEventListener('click', loadHeatMapRealtime);

// Load diversification
async function loadDiversification() {
    try {
        const data = await get('/portfolio/diversification');
        diversificationData = data;
        const sectors = data.sectorAllocation || {};
        const exchanges = data.exchangeAllocation || {};
        const suggestions = data.suggestions || [];

        const ctxSector = document.getElementById('chartSector');
        if (ctxSector && window.Chart && Object.keys(sectors).length) {
            new Chart(ctxSector, {
                type: 'doughnut',
                data: {
                    labels: Object.keys(sectors),
                    datasets: [{
                        data: Object.values(sectors),
                        backgroundColor: ['#00d09c', '#00b386', '#059669', '#0d9488', '#14b8a6', '#2dd4bf', '#5eead4', '#99f6e4']
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: { legend: { position: 'right' } }
                }
            });
        }

        const ctxExDiv = document.getElementById('chartExchangeDiv');
        if (ctxExDiv && window.Chart && Object.keys(exchanges).length) {
            new Chart(ctxExDiv, {
                type: 'pie',
                data: {
                    labels: Object.keys(exchanges),
                    datasets: [{
                        data: Object.values(exchanges),
                        backgroundColor: ['#00d09c', '#00b386']
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: { legend: { position: 'bottom' } }
                }
            });
        }

        const ul = document.getElementById('diversificationSuggestions');
        ul.innerHTML = suggestions.length
            ? suggestions.map(s => `<li>${escape(s)}</li>`).join('')
            : '<li>Add holdings to see diversification tips.</li>';
    } catch (e) {
        console.error('Diversification load error:', e);
    }
}

function escape(str) {
    if (str == null) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// Initial load
(async function init() {
    await loadDashboard();
    await loadStocks();
    await loadRecommendations('all');
    await loadHeatMap();
    await loadDiversification();
})();

