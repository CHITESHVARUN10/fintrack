export type Guide = {
  id: string
  title: string
  summary: string
  route: string
  action: string
  steps: [string, string][]
}

export const guides: Guide[] = [
  { id: 'start', title: 'Getting started', summary: 'Set up your account and record your first payment.', route: '/register', action: 'Create an account', steps: [
    ['Set up your account', 'Register with your name, email address and a password. If someone invited you by email, use their activation link instead.'],
    ['Choose your household', 'Open Family in Settings. If you do not already belong to a family, create one or enter an invite code. A family admin reviews requests to join.'],
    ['Record your first expense', 'Open Transactions and add a payment. Enter the amount, date, category and who you paid. Save it, then open the row to review the details.'],
  ] },
  { id: 'dashboard', title: 'Read your dashboard', summary: 'Get a monthly overview of income, spending and commitments.', route: '/dashboard', action: 'Open dashboard', steps: [
    ['Check the month', 'Compare income and outflow, then look at the spending breakdown to see which categories account for the most money.'],
    ['Look ahead', 'Review upcoming payments for subscriptions and scheduled investments. Open the corresponding record to check its amount and due date.'],
  ] },
  { id: 'income', title: 'Track income', summary: 'Keep salary, freelance work and other income streams together.', route: '/income', action: 'Open income', steps: [
    ['Add income', 'Open Income and add a source. Choose Regular monthly or Variable or occasional. For a regular source, enter the monthly amount and the day you expect it to arrive.'],
    ['Review your records', 'Check the income list when reconciling a month. Open an existing record to correct its details.'],
  ] },
  { id: 'transactions', title: 'Review transactions', summary: 'Find a payment, correct its category or check a possible duplicate.', route: '/transactions', action: 'Open transactions', steps: [
    ['Find the payment', 'Narrow the ledger by date, vendor or payment mode. Use the family view when reviewing shared transactions.'],
    ['Review the details', 'Select a row to inspect the amount, payee and source records. Correct the category or visibility as needed.'],
    ['Resolve a possible match', 'For an entry pending review, compare the source records. Merge only if both describe the same payment, or keep them separate.'],
  ] },
  { id: 'import', title: 'Import a statement or screenshot', summary: 'Bring existing payments into your ledger and review the matches.', route: '/import', action: 'Open import', steps: [
    ['Choose your file', 'Upload a bank CSV or Excel statement with dates, descriptions and amounts. For a UPI payment image, use the screenshot uploader.'],
    ['Check the import result', 'FinStack reads statements on its server. For screenshots it sends the selected image to Google Gemini to extract payment details.'],
    ['Review your ledger', 'Look at import history for the batch result. Check amounts, dates and payees in Transactions, especially entries marked for review.'],
  ] },
  { id: 'family-dashboard', title: 'Share a month with family', summary: 'Choose which months contribute to your household spending view.', route: '/settings#sharing', action: 'Manage sharing', steps: [
    ['Choose the month', 'Open month sharing in Settings and choose the month you want to share with your household.'],
    ['Check individual entries', 'Transactions marked Private stay out of other members’ shared ledger views, including in a shared month.'],
    ['Explore the family dashboard', 'Set a date range and compare spending by member, category, vendor or payment mode. If a month looks incomplete, check which members shared it.'],
  ] },
  { id: 'budgets', title: 'Set a budget', summary: 'Give spending a limit and check how much is left.', route: '/budgets', action: 'Open budgets', steps: [
    ['Choose a limit', 'Open Budgets and add a budget. Select its scope and enter the amount you want to track.'],
    ['Check progress', 'Compare recorded spending with the limit. Review the underlying transactions if a category looks unusually high.'],
  ] },
  { id: 'subscriptions', title: 'Manage subscriptions', summary: 'Track recurring charges and connect them to actual payments.', route: '/subscriptions', action: 'Open subscriptions', steps: [
    ['Enter the schedule', 'Add the service name, amount, billing frequency and billing date.'],
    ['Link the payment', 'Open the subscription and review suggested ledger entries. Check the amount and date before linking an existing charge.'],
  ] },
  { id: 'investments', title: 'Track investments', summary: 'Review holdings, contributions, purchases and payouts.', route: '/investments', action: 'Open investments', steps: [
    ['Record a holding', 'Choose the investment type and enter its details. For a fixed deposit, include the principal, opening date, interest rate and term.'],
    ['Connect related payments', 'Open the holding to link relevant transactions, such as a stock purchase, dividend, deposit funding or maturity payout.'],
  ] },
  { id: 'vendors', title: 'Organize vendors', summary: 'Make repeat payments easier to recognize and categorize.', route: '/vendors', action: 'Open vendors', steps: [
    ['Find the vendor', 'Search by name or payment identifier. Open the vendor to see associated transactions and products.'],
    ['Improve future matches', 'Correct a category or associate a product with a typical amount. Vendor mappings are shared within the family directory.'],
  ] },
  { id: 'reports', title: 'Download reports', summary: 'Export a monthly, annual, category, family or tax report.', route: '/reports', action: 'Open reports', steps: [
    ['Choose a report', 'Select the report type and its period. Family and category reports use a start and end date.'],
    ['Download your copy', 'Choose PDF for a readable report or Excel for a spreadsheet. The tax summary is available as a PDF. Select Generate Report.'],
  ] },
  { id: 'tax', title: 'Compare tax estimates', summary: 'See how your saved income and deductions affect an estimate.', route: '/tax', action: 'Open tax calculator', steps: [
    ['Review the inputs', 'Check the financial year, recorded income and eligible payments before comparing estimates.'],
    ['Read the comparison', 'Review taxable income and estimated tax under each regime. Use the tax summary in Reports to keep a copy.'],
  ] },
  { id: 'search', title: 'Find your way around', summary: 'Jump to a page or find a vendor, payment or investment.', route: '/dashboard', action: 'Open dashboard', steps: [
    ['Open search', 'Use the search control in the app header, or press Command K on Mac or Control K on Windows.'],
    ['Choose a result', 'Enter a name or keyword. Use the arrow keys and Enter to open a match, or Escape to close search.'],
  ] },
  { id: 'appearance', title: 'Account settings', summary: 'Manage appearance, family sharing and account requests.', route: '/settings', action: 'Open settings', steps: [
    ['Set your theme', 'Choose light or dark in Appearance. The website remembers your choice in this browser.'],
    ['Request deletion', 'In Settings, open Delete Account to prepare an email request. Send that email to start the deletion process.'],
  ] },
]
