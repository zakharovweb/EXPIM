(() => {
  const money = new Intl.NumberFormat('ru-RU', {
    style: 'currency', currency: 'RUB', maximumFractionDigits: 0
  });
  const integer = new Intl.NumberFormat('ru-RU');
  const percent = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: 1, maximumFractionDigits: 1
  });

  const state = { view: 'overview', productSearchTimer: null };
  const el = {
    period: document.getElementById('period-select'),
    marketplace: document.getElementById('marketplace-select'),
    error: document.getElementById('error-banner'),
    pageTitle: document.getElementById('page-title'),
    pageSubtitle: document.getElementById('page-subtitle'),
    breadcrumb: document.getElementById('breadcrumb-current')
  };

  const formatMoney = (value) => money.format(Number(value) || 0);
  const formatNumber = (value) => integer.format(Number(value) || 0);
  const formatPercent = (value) => `${percent.format(Number(value) || 0)}%`;

  function setText(id, value) {
    const node = document.getElementById(id);
    if (node) node.textContent = value;
  }

  function showError(message) {
    el.error.textContent = message;
    el.error.hidden = false;
  }

  function clearError() {
    el.error.hidden = true;
    el.error.textContent = '';
  }

  function filters() {
    const days = Number(el.period.value);
    const to = new Date().toISOString().slice(0, 10);
    const fromDate = new Date(`${to}T00:00:00.000Z`);
    fromDate.setUTCDate(fromDate.getUTCDate() - days + 1);
    return {
      from: fromDate.toISOString().slice(0, 10),
      to,
      marketplace: el.marketplace.value
    };
  }

  function profitabilityClass(value) {
    return Number(value) < 0 ? 'negative' : 'positive';
  }

  function createCell(text, className = '') {
    const cell = document.createElement('td');
    cell.textContent = text;
    if (className) cell.className = className;
    return cell;
  }

  function renderKpis(totals) {
    setText('kpi-revenue', formatMoney(totals.revenue));
    setText('kpi-profit', formatMoney(totals.profit));
    setText('kpi-margin', formatPercent(totals.marginPercent));
    setText('kpi-units', formatNumber(totals.netUnits));
  }

  function renderTopProducts(items) {
    const body = document.getElementById('top-products-body');
    body.replaceChildren();

    if (!items.length) {
      const row = document.createElement('tr');
      const cell = createCell('За выбранный период данных нет.', 'loading-cell');
      cell.colSpan = 6;
      row.append(cell);
      body.append(row);
      return;
    }

    items.forEach((product) => {
      const row = document.createElement('tr');
      const title = createCell(product.title, 'product-title-cell');
      title.title = product.title;
      row.append(
        title,
        createCell(product.sku, 'mono-cell'),
        createCell(formatNumber(product.netUnits)),
        createCell(formatMoney(product.revenue)),
        createCell(formatMoney(product.profit), profitabilityClass(product.profit)),
        createCell(formatPercent(product.marginPercent), profitabilityClass(product.marginPercent))
      );
      body.append(row);
    });
  }

  function renderProducts(items, pagination) {
    const body = document.getElementById('products-body');
    body.replaceChildren();
    setText('products-count', `Найдено: ${formatNumber(pagination.total)}`);

    if (!items.length) {
      const row = document.createElement('tr');
      const cell = createCell('По заданным условиям товары не найдены.', 'loading-cell');
      cell.colSpan = 8;
      row.append(cell);
      body.append(row);
      return;
    }

    items.forEach((product) => {
      const expenses = product.costOfGoods + product.commission +
        product.logistics + product.advertising;
      const row = document.createElement('tr');
      row.append(
        createCell(product.title, 'product-title-cell'),
        createCell(product.sku, 'mono-cell'),
        createCell(product.category),
        createCell(formatNumber(product.netUnits)),
        createCell(formatMoney(product.revenue)),
        createCell(formatMoney(expenses)),
        createCell(formatMoney(product.profit), profitabilityClass(product.profit)),
        createCell(formatPercent(product.marginPercent), profitabilityClass(product.marginPercent))
      );
      body.append(row);
    });
  }

  function metricPair(labelText, valueText) {
    const pair = document.createElement('div');
    pair.className = 'metric-pair';
    const label = document.createElement('span');
    label.textContent = labelText;
    const value = document.createElement('strong');
    value.textContent = valueText;
    pair.append(label, value);
    return pair;
  }

  function renderMarketplaces(rows) {
    const cards = document.getElementById('marketplace-cards');
    const body = document.getElementById('marketplaces-body');
    cards.replaceChildren();
    body.replaceChildren();

    if (!rows.length) {
      cards.textContent = 'За выбранный период данных нет.';
      return;
    }

    rows.forEach((marketplace) => {
      const card = document.createElement('article');
      card.className = 'panel marketplace-card';
      const top = document.createElement('div');
      top.className = 'marketplace-card-top';

      const name = document.createElement('h2');
      name.textContent = marketplace.name;
      const mark = document.createElement('span');
      mark.className = `marketplace-mark ${marketplace.code}`;
      mark.textContent = marketplace.code === 'ozon' ? 'O' : 'W';
      top.append(name, mark);

      const revenue = document.createElement('strong');
      revenue.className = 'marketplace-revenue';
      revenue.textContent = formatMoney(marketplace.revenue);
      const caption = document.createElement('span');
      caption.className = 'marketplace-caption';
      caption.textContent = 'Выручка после возвратов';

      const detail = document.createElement('div');
      detail.className = 'marketplace-detail';
      detail.append(
        metricPair('Расчётная прибыль', formatMoney(marketplace.profit)),
        metricPair('Маржинальность', formatPercent(marketplace.marginPercent)),
        metricPair('Продано, нетто', formatNumber(marketplace.netUnits))
      );
      card.append(top, revenue, caption, detail);
      cards.append(card);

      const row = document.createElement('tr');
      row.append(
        createCell(marketplace.name, 'product-title-cell'),
        createCell(formatNumber(marketplace.orders)),
        createCell(formatNumber(marketplace.netUnits)),
        createCell(formatMoney(marketplace.revenue)),
        createCell(formatMoney(marketplace.commission)),
        createCell(formatMoney(marketplace.logistics)),
        createCell(formatMoney(marketplace.advertising)),
        createCell(formatMoney(marketplace.profit), profitabilityClass(marketplace.profit))
      );
      body.append(row);
    });
  }

  async function loadDashboard() {
    clearError();
    try {
      const dashboard = await window.ExpimApi.get('/api/analytics/dashboard', filters());
      renderKpis(dashboard.totals);
      renderTopProducts(dashboard.topProducts);
      renderMarketplaces(dashboard.marketplaces);
      window.ExpimCharts.renderTrend(dashboard.trend);
      window.ExpimCharts.renderChannels(dashboard.marketplaces);

      setText('range-label', `${dashboard.range.from} — ${dashboard.range.to}`);
      setText('updated-at', `Данные обновлены: ${new Date(dashboard.generatedAt).toLocaleTimeString('ru-RU', {
        hour: '2-digit', minute: '2-digit'
      })}`);
    } catch (error) {
      showError(error.message);
    }
  }

  async function loadProducts() {
    clearError();
    const params = {
      ...filters(),
      search: document.getElementById('product-search').value.trim(),
      sort: document.getElementById('product-sort').value,
      page: 1,
      pageSize: 100
    };

    try {
      const result = await window.ExpimApi.get('/api/analytics/products', params);
      renderProducts(result.items, result.pagination);
    } catch (error) {
      showError(error.message);
    }
  }

  function switchView(view) {
    const viewNames = ['overview', 'products', 'marketplaces'];
    const copy = {
      overview: ['Обзор продаж', 'Ключевые показатели и эффективность товарного портфеля.'],
      products: ['Эффективность товаров', 'Продажи, расходы и расчётная экономика по каждому SKU.'],
      marketplaces: ['Маркетплейсы', 'Сравнение продаж и затрат по каналам.']
    };
    if (!viewNames.includes(view)) return;
    state.view = view;

    viewNames.forEach((name) => {
      const panel = document.getElementById(`${name}-view`);
      const visible = name === view;
      panel.hidden = !visible;
      panel.classList.toggle('is-visible', visible);
    });

    document.querySelectorAll('[data-view]').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.view === view);
    });

    el.pageTitle.textContent = copy[view][0];
    el.pageSubtitle.textContent = copy[view][1];
    el.breadcrumb.textContent = copy[view][0];

    if (view === 'products') loadProducts();
    else loadDashboard();
  }

  document.querySelectorAll('[data-view]').forEach((button) => {
    button.addEventListener('click', () => switchView(button.dataset.view));
  });
  document.querySelectorAll('[data-go]').forEach((button) => {
    button.addEventListener('click', () => switchView(button.dataset.go));
  });

  el.period.addEventListener('change', () => {
    loadDashboard();
    if (state.view === 'products') loadProducts();
  });
  el.marketplace.addEventListener('change', () => {
    loadDashboard();
    if (state.view === 'products') loadProducts();
  });

  document.getElementById('product-sort').addEventListener('change', loadProducts);
  document.getElementById('product-search').addEventListener('input', () => {
    clearTimeout(state.productSearchTimer);
    state.productSearchTimer = setTimeout(loadProducts, 250);
  });

  loadDashboard();
})();
