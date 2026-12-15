export const widget = {
  storageKey: 'angler-pocket.widget-snapshot',
  // The rows of the After Hours widget; more would not fit the size the widget is declared with.
  afterHoursRows: 3,
  // The holdings the Portfolio widget lists under its total.
  portfolioRows: 3,
  // The two widgets of app.json, by their names.
  portfolioName: 'Portfolio',
  afterHoursName: 'AfterHours',
} as const
