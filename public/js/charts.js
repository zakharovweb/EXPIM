window.ExpimCharts = (() => {
  let salesChart;
  let channelChart;
  const money = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });

  function renderTrend(rows) {
    const canvas = document.getElementById('sales-chart');
    if (!canvas || !window.Chart) return;
    salesChart?.destroy();

    salesChart = new Chart(canvas, {
      type: 'line',
      data: {
        labels: rows.map((row) => new Date(`${row.date}T00:00:00`).toLocaleDateString('ru-RU', {
          day: 'numeric', month: 'short'
        })),
        datasets: [{
          label: 'Выручка',
          data: rows.map((row) => row.revenue),
          borderColor: '#4f7cff',
          backgroundColor: 'rgba(79, 124, 255, 0.12)',
          fill: true,
          tension: 0.35,
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { intersect: false, mode: 'index' },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#111827',
            padding: 12,
            callbacks: { label: (context) => ` ${money.format(context.parsed.y)} ₽` }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#8792a5', maxTicksLimit: 8, maxRotation: 0 }
          },
          y: {
            beginAtZero: true,
            grid: { color: '#edf0f5' },
            ticks: {
              color: '#8792a5',
              callback: (value) => `${money.format(value / 1000)} тыс.`
            }
          }
        }
      }
    });
  }

  function renderChannels(rows) {
    const canvas = document.getElementById('channel-chart');
    const legend = document.getElementById('channel-legend');
    if (!canvas || !window.Chart) return;
    channelChart?.destroy();

    const palette = ['#4f7cff', '#a78bfa'];
    channelChart = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: rows.map((row) => row.name),
        datasets: [{
          data: rows.map((row) => Math.max(0, row.revenue)),
          backgroundColor: palette,
          borderWidth: 0,
          hoverOffset: 4,
          spacing: 3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '76%',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#111827',
            padding: 12,
            callbacks: {
              label: (context) => ` ${context.label}: ${money.format(context.raw)} ₽`
            }
          }
        }
      }
    });

    legend.replaceChildren();
    rows.forEach((row, index) => {
      const item = document.createElement('div');
      item.className = 'legend-item';
      const dot = document.createElement('span');
      dot.className = `legend-dot legend-color-${index % palette.length}`;
      const label = document.createElement('span');
      label.textContent = row.name;
      const amount = document.createElement('strong');
      amount.textContent = `${money.format(row.revenue)} ₽`;
      item.append(dot, label, amount);
      legend.append(item);
    });
  }

  return { renderTrend, renderChannels };
})();
