const API_BASE = "https://api.frankfurter.dev/v1";

const CURRENCY_NAMES = {
  AUD: "Australian Dollar",
  BGN: "Bulgarian Lev",
  BRL: "Brazilian Real",
  CAD: "Canadian Dollar",
  CHF: "Swiss Franc",
  CNY: "Chinese Yuan",
  CZK: "Czech Koruna",
  DKK: "Danish Krone",
  EUR: "Euro",
  GBP: "British Pound",
  HKD: "Hong Kong Dollar",
  HUF: "Hungarian Forint",
  IDR: "Indonesian Rupiah",
  ILS: "Israeli Shekel",
  INR: "Indian Rupee",
  ISK: "Icelandic Króna",
  JPY: "Japanese Yen",
  KRW: "South Korean Won",
  MXN: "Mexican Peso",
  MYR: "Malaysian Ringgit",
  NOK: "Norwegian Krone",
  NZD: "New Zealand Dollar",
  PHP: "Philippine Peso",
  PLN: "Polish Złoty",
  RON: "Romanian Leu",
  SEK: "Swedish Krona",
  SGD: "Singapore Dollar",
  THB: "Thai Baht",
  TRY: "Turkish Lira",
  USD: "US Dollar",
  ZAR: "South African Rand",
};

const POPULAR_COMPARE = ["EUR", "GBP", "JPY", "INR", "AUD", "CAD", "CHF", "CNY"];

const state = {
  currencies: [],
  periodDays: 7,
  chart: null,
  latestRates: null,
  debounceTimer: null,
};

const $ = (id) => document.getElementById(id);

const els = {
  amount: $("amount"),
  fromCurrency: $("fromCurrency"),
  toCurrency: $("toCurrency"),
  swapBtn: $("swapBtn"),
  resultValue: $("resultValue"),
  resultRate: $("resultRate"),
  lastUpdated: $("lastUpdated"),
  historySubtitle: $("historySubtitle"),
  statCurrent: $("statCurrent"),
  statLow: $("statLow"),
  statHigh: $("statHigh"),
  statChange: $("statChange"),
  historyTableBody: $("historyTableBody"),
  baseCurrency: $("baseCurrency"),
  compareGrid: $("compareGrid"),
  toast: $("toast"),
};

function showToast(message, isError = false) {
  els.toast.textContent = message;
  els.toast.classList.toggle("error", isError);
  els.toast.classList.add("visible");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => els.toast.classList.remove("visible"), 3500);
}

function formatNumber(value, currency) {
  const noDecimals = ["JPY", "KRW", "IDR", "HUF"].includes(currency);
  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: noDecimals ? 0 : 2,
    maximumFractionDigits: noDecimals ? 0 : 4,
  }).format(value);
}

function formatRate(value) {
  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 4,
    maximumFractionDigits: 6,
  }).format(value);
}

function formatDate(dateStr) {
  return new Date(dateStr + "T12:00:00").toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function getDateRange(days) {
  const end = new Date();
  end.setDate(end.getDate() - 1);
  const start = new Date(end);
  start.setDate(start.getDate() - (days - 1));
  const fmt = (d) => d.toISOString().slice(0, 10);
  return { start: fmt(start), end: fmt(end) };
}

async function fetchCurrencies() {
  const res = await fetch(`${API_BASE}/currencies`);
  if (!res.ok) throw new Error("Failed to load currencies");
  const data = await res.json();
  return Object.keys(data).sort();
}

async function fetchLatest(from, to) {
  const res = await fetch(`${API_BASE}/latest?from=${from}&to=${to}`);
  if (!res.ok) throw new Error("Failed to fetch latest rate");
  return res.json();
}

async function fetchHistorical(from, to, days) {
  const { start, end } = getDateRange(days);
  const res = await fetch(`${API_BASE}/${start}..${end}?from=${from}&to=${to}`);
  if (!res.ok) throw new Error("Failed to fetch historical rates");
  return res.json();
}

async function fetchRatesForBase(base, targets) {
  const list = targets.filter((c) => c !== base).join(",");
  if (!list) return { base, date: null, rates: {} };
  const res = await fetch(`${API_BASE}/latest?from=${base}&to=${list}`);
  if (!res.ok) throw new Error("Failed to fetch comparison rates");
  return res.json();
}

function populateSelects(codes) {
  const selects = [els.fromCurrency, els.toCurrency, els.baseCurrency];
  const options = codes
    .map(
      (code) =>
        `<option value="${code}">${code} — ${CURRENCY_NAMES[code] || code}</option>`
    )
    .join("");

  selects.forEach((select) => {
    select.innerHTML = options;
  });

  els.fromCurrency.value = "USD";
  els.toCurrency.value = "EUR";
  els.baseCurrency.value = "USD";
}

function getChartColors() {
  const style = getComputedStyle(document.documentElement);
  return {
    accent: style.getPropertyValue("--accent").trim() || "#3b9eff",
    textMuted: style.getPropertyValue("--text-muted").trim() || "#8b9cb3",
    border: "rgba(255, 255, 255, 0.08)",
  };
}

function renderChart(labels, rates, from, to) {
  const ctx = $("rateChart").getContext("2d");
  const colors = getChartColors();

  if (state.chart) {
    state.chart.destroy();
  }

  state.chart = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: `1 ${from} → ${to}`,
          data: rates,
          borderColor: colors.accent,
          backgroundColor: colors.accent + "22",
          fill: true,
          tension: 0.35,
          pointRadius: labels.length > 14 ? 0 : 3,
          pointHoverRadius: 5,
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#243044",
          titleColor: "#e8edf4",
          bodyColor: "#8b9cb3",
          borderColor: "rgba(255,255,255,0.1)",
          borderWidth: 1,
          callbacks: {
            label: (ctx) => ` Rate: ${formatRate(ctx.parsed.y)}`,
          },
        },
      },
      scales: {
        x: {
          grid: { color: colors.border },
          ticks: { color: colors.textMuted, maxTicksLimit: 8 },
        },
        y: {
          grid: { color: colors.border },
          ticks: {
            color: colors.textMuted,
            callback: (v) => formatRate(v),
          },
        },
      },
    },
  });
}

function updateConversionUI(data, amount, from, to) {
  const rate = data.rates[to];
  const converted = amount * rate;

  els.resultValue.textContent = `${formatNumber(converted, to)} ${to}`;
  els.resultRate.textContent = `1 ${from} = ${formatRate(rate)} ${to}`;

  const date = new Date(data.date + "T12:00:00");
  els.lastUpdated.textContent = `Rates as of ${date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  })}`;
}

function updateHistoryUI(historical, from, to) {
  const entries = Object.entries(historical.rates)
    .map(([date, rates]) => ({ date, rate: rates[to] }))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (entries.length === 0) {
    showToast("No historical data available for this pair", true);
    return;
  }

  const rates = entries.map((e) => e.rate);
  const labels = entries.map((e) => formatDate(e.date));
  const current = rates[rates.length - 1];
  const first = rates[0];
  const low = Math.min(...rates);
  const high = Math.max(...rates);
  const changePct = ((current - first) / first) * 100;

  els.historySubtitle.textContent = `1 ${from} in ${to} — last ${state.periodDays} days`;
  els.statCurrent.textContent = formatRate(current);
  els.statLow.textContent = formatRate(low);
  els.statHigh.textContent = formatRate(high);

  const changeEl = els.statChange;
  const sign = changePct >= 0 ? "+" : "";
  changeEl.textContent = `${sign}${changePct.toFixed(2)}%`;
  changeEl.className = "stat__value " + (changePct > 0 ? "positive" : changePct < 0 ? "negative" : "");

  renderChart(labels, rates, from, to);

  els.historyTableBody.innerHTML = [...entries]
    .reverse()
    .map((entry, i, arr) => {
      const prev = arr[i + 1];
      let changeHtml = '<span class="change-neutral">—</span>';
      if (prev) {
        const diff = entry.rate - prev.rate;
        const pct = (diff / prev.rate) * 100;
        const cls = diff > 0 ? "change-up" : diff < 0 ? "change-down" : "change-neutral";
        const arrow = diff > 0 ? "▲" : diff < 0 ? "▼" : "—";
        changeHtml = `<span class="${cls}">${arrow} ${Math.abs(pct).toFixed(2)}%</span>`;
      }
      return `<tr>
        <td>${formatDate(entry.date)}</td>
        <td>${formatRate(entry.rate)}</td>
        <td>${formatNumber(entry.rate, to)} ${to}</td>
        <td>${changeHtml}</td>
      </tr>`;
    })
    .join("");
}

function updateCompareGrid(data, base) {
  const targets = POPULAR_COMPARE.filter((c) => c !== base);
  els.compareGrid.innerHTML = targets
    .map((code) => {
      const rate = data.rates[code];
      if (rate == null) return "";
      return `<div class="compare-item">
        <span class="compare-item__code">${code}</span>
        <span class="compare-item__name">${CURRENCY_NAMES[code] || code}</span>
        <span class="compare-item__value">${formatNumber(rate, code)}</span>
      </div>`;
    })
    .join("");
}

async function refreshAll() {
  const amount = parseFloat(els.amount.value) || 0;
  const from = els.fromCurrency.value;
  const to = els.toCurrency.value;
  const base = els.baseCurrency.value;

  if (from === to) {
    els.resultValue.textContent = `${formatNumber(amount, to)} ${to}`;
    els.resultRate.textContent = "Same currency selected";
    return;
  }

  try {
    document.querySelector(".card--converter").classList.add("loading");

    const [latest, historical, compareData] = await Promise.all([
      fetchLatest(from, to),
      fetchHistorical(from, to, state.periodDays),
      fetchRatesForBase(base, POPULAR_COMPARE),
    ]);

    state.latestRates = latest;
    updateConversionUI(latest, amount, from, to);
    updateHistoryUI(historical, from, to);
    updateCompareGrid(compareData, base);
  } catch (err) {
    console.error(err);
    showToast(err.message || "Could not load exchange rates. Check your connection.", true);
  } finally {
    document.querySelector(".card--converter").classList.remove("loading");
  }
}

function debouncedRefresh() {
  clearTimeout(state.debounceTimer);
  state.debounceTimer = setTimeout(refreshAll, 300);
}

function bindEvents() {
  els.amount.addEventListener("input", debouncedRefresh);
  els.fromCurrency.addEventListener("change", refreshAll);
  els.toCurrency.addEventListener("change", refreshAll);
  els.baseCurrency.addEventListener("change", async () => {
    try {
      const data = await fetchRatesForBase(els.baseCurrency.value, POPULAR_COMPARE);
      updateCompareGrid(data, els.baseCurrency.value);
    } catch {
      showToast("Failed to update comparison", true);
    }
  });

  els.swapBtn.addEventListener("click", () => {
    const temp = els.fromCurrency.value;
    els.fromCurrency.value = els.toCurrency.value;
    els.toCurrency.value = temp;
    refreshAll();
  });

  document.querySelectorAll(".period-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".period-tab").forEach((t) => {
        t.classList.remove("active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("active");
      tab.setAttribute("aria-selected", "true");
      state.periodDays = parseInt(tab.dataset.days, 10);
      refreshAll();
    });
  });
}

async function init() {
  try {
    state.currencies = await fetchCurrencies();
    populateSelects(state.currencies);
    bindEvents();
    await refreshAll();
  } catch (err) {
    console.error(err);
    showToast("Failed to initialize. Please refresh the page.", true);
    els.lastUpdated.textContent = "Unable to load rates";
  }
}

init();
