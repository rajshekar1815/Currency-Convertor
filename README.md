Inter ID: CITS6474
# Currency Converter

A web application to convert between currencies and compare exchange rates over the last few days. Built with vanilla HTML, CSS, and JavaScript — no build step required.


## Features

- **Currency conversion** — Enter an amount, pick a source and target currency, and see the converted value with the live exchange rate.
- **Historical comparison** — View rate trends over the last **7, 14, or 30 days** with an interactive chart, summary stats (current, lowest, highest, % change), and a daily breakdown table.
- **Multi-currency compare** — See how 1 unit of a base currency equals in popular currencies (EUR, GBP, JPY, INR, and more) today.
- **30+ currencies** — Supports major world currencies via the Frankfurter API.
- **Responsive design** — Works on desktop and mobile.

## Tech Stack

- HTML, CSS, JavaScript (ES modules)
- [Chart.js](https://www.chartjs.org/) — historical rate charts
- [Frankfurter API](https://www.frankfurter.app/) — exchange rates (ECB data, no API key needed)

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (optional, for the local dev server)
- A modern web browser

### Run locally

1. Clone or download this project.
2. Open a terminal in the project folder.
3. Start the dev server:

```powershell
npm start
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

You can also open `index.html` directly in a browser, but using a local server is recommended for reliable API requests.

## Project Structure

```
currency-convertor/
├── index.html    # App layout
├── styles.css    # Styles and responsive layout
├── app.js        # Conversion logic, API calls, chart rendering
├── package.json  # Dev server scripts
└── README.md
```

## How It Works

1. **Convert** — Select currencies and an amount. Rates are fetched from Frankfurter and updated when you change inputs or swap currencies.
2. **Compare over time** — Choose 7, 14, or 30 days to load historical rates for the selected pair and display the trend chart and stats.
3. **Compare currencies** — Pick a base currency to see equivalent values in other major currencies for the latest available date.

## API

Exchange rates are provided by [Frankfurter](https://www.frankfurter.app/), which uses European Central Bank reference data. Rates are for reference only and may not reflect real-time market or bank rates.

## License

This project is open source and available for personal and educational use.
