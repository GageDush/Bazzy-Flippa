const API_URL = 'https://api.hypixel.net/v2/skyblock/bazaar';

const cardContainer = document.getElementById('cardContainer');
const statusEl = document.getElementById('status');
const filterInput = document.getElementById('filterInput');

let lastProducts = null;

async function loadBazaar() {
  statusEl.textContent = 'Loading prices from Hypixel…';

  try {
    const res = await fetch(API_URL);
    if (!res.ok) {
      throw new Error('HTTP error ' + res.status);
    }
    const data = await res.json();
    if (!data.success) {
      throw new Error('API returned success = false');
    }

    lastProducts = data.products;
    buildCards();
    statusEl.textContent = 'Last updated: ' + new Date().toLocaleTimeString();
  } catch (err) {
    console.error(err);
    statusEl.textContent = 'Failed to load prices. Check console (F12) for errors.';
  }
}

function buildCards() {
  if (!lastProducts) return;

  const filter = filterInput.value.trim().toUpperCase();
  cardContainer.innerHTML = '';

  let items = Object.entries(lastProducts).map(([id, info]) => {
    const qs = info.quick_status;
    const buy = qs.buyPrice;
    const sell = qs.sellPrice;
    const margin = sell * 0.99 - buy;
    const marginPct = margin / buy;
    const spread = sell - buy;
    const liquidityScore = Math.min(qs.buyVolume, qs.sellVolume);

    return {
      id,
      qs,
      buy,
      sell,
      margin,
      marginPct,
      spread,
      liquidityScore
    };
  });

  if (filter) {
    items = items.filter(item => item.id.includes(filter));
  }

  items.sort((a, b) => b.marginPct - a.marginPct);
  items = items.slice(0, 40);

  for (const item of items) {
    const card = document.createElement('div');
    card.className = 'card';

    const rawScore = item.marginPct * 20;
    const score = Math.max(-10, Math.min(10, rawScore));
    const scoreText = score.toFixed(1);

    let scoreClass = 'score-yellow';
    if (score >= 4) scoreClass = 'score-green';
    else if (score <= 1) scoreClass = 'score-red';

    let liqTag = 'Low vol';
    if (item.liquidityScore > 500000) liqTag = 'High vol';
    else if (item.liquidityScore > 100000) liqTag = 'Med vol';

    const riskTag = item.marginPct > 0.5 ? 'Spicy' : 'Stable';
    const riskClass = item.marginPct > 0.5 ? 'tag--risk-high' : 'tag--risk-low';

    const spreadPct = item.marginPct * 100;

    card.innerHTML = `
      <div class="card-header">
        <div>
          <div class="item-id">${item.id}</div>
          <div class="pill">
            <span>Bazaar</span>
            <span>Instant flip</span>
          </div>
        </div>
        <div class="score-badge ${scoreClass}">
          ${scoreText}
        </div>
      </div>

      <div class="metric-row">
        <span class="label">Buy</span>
        <strong>${item.buy.toFixed(2)}</strong>
      </div>
      <div class="metric-row">
        <span class="label">Sell</span>
        <strong>${item.sell.toFixed(2)}</strong>
      </div>
      <div class="metric-row">
        <span class="label">Margin</span>
        <strong>${item.margin.toFixed(2)}</strong>
      </div>
      <div class="metric-row">
        <span class="label">ROI</span>
        <strong>${spreadPct.toFixed(1)}%</strong>
      </div>

      <div class="divider"></div>

      <div class="tag-row">
        <div class="tag tag--liquidity">${liqTag}</div>
        <div class="tag ${riskClass}">${riskTag}</div>
        <div class="tag tag--spread">Spread</div>
      </div>
    `;

    cardContainer.appendChild(card);
  }

  if (items.length === 0) {
    cardContainer.innerHTML =
      '<div style="color:#9ca3af;font-size:0.9rem;">No items match your filter.</div>';
  }
}

filterInput.addEventListener('input', buildCards);

loadBazaar();
setInterval(loadBazaar, 60000);
