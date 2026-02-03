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

// Load Dumb Money heat map
async function loadHeatMap() {
    try {
        const data = await get('/dumb-money/heat-map');
        heatMapData = data;
        renderHeatMap(data);
    } catch (e) {
        console.error('Heat map load error:', e);
    }
}

function renderHeatMap(data) {
    const container = document.getElementById('dumbMoneyHeatMap');
    container.innerHTML = data.map(d => {
        const level = (d.heatLevel || 'NEUTRAL').toLowerCase().replace(' ', '');
        const cls = level === 'overheated' ? 'overheated' : level === 'warm' ? 'warm' : level === 'neutral' ? 'neutral' : 'cool';
        return `<div class="heat-cell ${cls}" title="Retail: ${d.retailFlowScore || 0} | Buzz: ${d.buzzScore || 0}">
            <span class="symbol">${escape(d.symbol)}</span>
            <span class="heat">${(d.heatScore || 0).toFixed(0)}</span>
        </div>`;
    }).join('');
}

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
