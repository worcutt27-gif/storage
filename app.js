const STARTING_CASH = 10000;

const state = {
  startingCash: STARTING_CASH,
  cash: STARTING_CASH,
  holdings: new Map(),
  history: [],
};

const elements = {
  startingCash: document.querySelector('#starting-cash'),
  cashBalance: document.querySelector('#cash-balance'),
  portfolioValue: document.querySelector('#portfolio-value'),
  portfolioBody: document.querySelector('#portfolio-body'),
  historyList: document.querySelector('#history-list'),
  form: document.querySelector('#trade-form'),
  message: document.querySelector('#form-message'),
  reset: document.querySelector('#reset'),
};

function formatMoney(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);
}

function renderSummary() {
  elements.startingCash.textContent = formatMoney(state.startingCash);
  elements.cashBalance.textContent = formatMoney(state.cash);

  let total = 0;
  for (const holding of state.holdings.values()) {
    total += holding.shares * holding.lastPrice;
  }
  elements.portfolioValue.textContent = formatMoney(total);
}

function renderPortfolio() {
  const rows = [];
  for (const [symbol, holding] of state.holdings.entries()) {
    rows.push(`
      <tr>
        <td>${symbol}</td>
        <td>${holding.shares}</td>
        <td>${formatMoney(holding.totalCost / holding.shares)}</td>
        <td>${formatMoney(holding.shares * holding.lastPrice)}</td>
      </tr>
    `);
  }

  if (rows.length === 0) {
    elements.portfolioBody.innerHTML = `
      <tr class="empty">
        <td colspan="4">No holdings yet. Place a buy trade to get started.</td>
      </tr>
    `;
  } else {
    elements.portfolioBody.innerHTML = rows.join('');
  }
}

function renderHistory() {
  if (state.history.length === 0) {
    elements.historyList.innerHTML = '<li class="empty">Your trades will appear here.</li>';
    return;
  }

  const items = state.history
    .slice()
    .reverse()
    .map((entry) => {
      const { timestamp, action, symbol, shares, price, total } = entry;
      return `
        <li>
          <strong>${timestamp}</strong>: ${action.toUpperCase()} ${shares} ${symbol} @ ${formatMoney(
        price
      )} (${formatMoney(total)})
        </li>
      `;
    });

  elements.historyList.innerHTML = items.join('');
}

function showMessage(message, type = 'success') {
  elements.message.textContent = message;
  elements.message.className = `form-message ${type}`;
}

function clearMessage() {
  elements.message.textContent = '';
  elements.message.className = 'form-message';
}

function handleTradeSubmit(event) {
  event.preventDefault();
  clearMessage();

  const formData = new FormData(elements.form);
  const symbolInput = (formData.get('symbol') || '').toString().trim();
  const symbol = symbolInput.toUpperCase();
  const shares = Number(formData.get('shares'));
  const price = Number(formData.get('price'));
  const action = formData.get('action');

  if (!/^[A-Z]+$/.test(symbol)) {
    showMessage('Symbol must contain letters only.', 'error');
    return;
  }

  if (!Number.isInteger(shares) || shares <= 0) {
    showMessage('Enter a whole number of shares greater than zero.', 'error');
    return;
  }

  if (!Number.isFinite(price) || price <= 0) {
    showMessage('Enter a price greater than zero.', 'error');
    return;
  }

  const total = shares * price;

  if (action === 'buy') {
    if (total > state.cash) {
      showMessage('Not enough cash for that trade.', 'error');
      return;
    }

    const existing = state.holdings.get(symbol) || {
      shares: 0,
      totalCost: 0,
      lastPrice: price,
    };

    existing.shares += shares;
    existing.totalCost += total;
    existing.lastPrice = price;

    state.holdings.set(symbol, existing);
    state.cash -= total;
  } else if (action === 'sell') {
    const existing = state.holdings.get(symbol);

    if (!existing || existing.shares < shares) {
      showMessage('You do not own enough shares to sell.', 'error');
      return;
    }

    const averageCost = existing.totalCost / existing.shares;
    existing.shares -= shares;
    existing.totalCost -= averageCost * shares;
    existing.lastPrice = price;
    state.cash += total;

    if (existing.shares === 0) {
      state.holdings.delete(symbol);
    } else {
      state.holdings.set(symbol, existing);
    }
  }

  state.history.push({
    timestamp: new Date().toLocaleString(),
    action,
    symbol,
    shares,
    price,
    total,
  });

  elements.form.reset();
  renderSummary();
  renderPortfolio();
  renderHistory();
  showMessage('Trade recorded.');
}

function resetAccount() {
  state.cash = state.startingCash;
  state.holdings.clear();
  state.history = [];
  elements.form.reset();
  clearMessage();
  renderSummary();
  renderPortfolio();
  renderHistory();
}

elements.form.addEventListener('submit', handleTradeSubmit);
elements.reset.addEventListener('click', resetAccount);

renderSummary();
renderPortfolio();
renderHistory();
