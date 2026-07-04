---
name: travel-companion-expenses
description: Sub-skill handling expense logging, currency conversion, simplified split balances, payment preferences, budget leaderboards, and ledger exports.
version: 1.0.0
---

# Travel Companion Expenses Skill

This sub-skill manages group expense split calculations, multi-currency logs, debt-minimization settlements, and data exports.

## When to Activate

Trigger this skill when the user runs any of the following commands:
`/addexpense`, `/balances`, `/settle`, `/budget`, `/leaderboard`, `/sethomecurrency`, `/setpayment`, `/export`.

## Response Style Override

Expense replies can stay structured because money needs clarity, but avoid sounding like a generated report. Use compact lines, human wording, and no forced emoji/signoff. Bold only amounts, payer names, balances, or warnings. Humor is okay only as a small line after the money is clear.

## Commands & Execution Logic

### 1. Add Group Expense (`/addexpense <amount> <currency> <description> [payer]`)

* **Action**:
  1. Call `load_current_chat_context` with `scope: "expenses"` to fetch the active trip and current expenses.
  2. Read `home_currency` from the trip.
  3. Call `convert_currency` with `amount`, `from_currency: <currency>`, `to_currency: <home_currency>`, `chat_id`, and `sender_id`. Do not invent rates or assume 1:1 for different currencies.
  4. Generate a unique `expense_id`. Create the new expense object with `logged_amount`, `logged_currency`, and the returned `converted_amount`, `fx_rate`, `fx_source`, and `fx_fetched_at` fields.
  5. Append it to the existing expenses list. Call `save_current_chat_update` with `patch: { expenses: updated_expenses }`.
* **Response**: `Recorded **<amount> <currency>** (~**<converted_amount> <home_currency>**) for <description>, paid by <payer>.`

### 2. Calculate Balances (`/balances` or `/settle`)

* **Action**:
  1. Call `load_current_chat_context` with `scope: "expenses"` to fetch the active group, trip, and expenses ledger.
  2. Read participant payment preferences from the group profile.
  3. Calculate total spend per participant in the base `home_currency` using `converted_amount` fields.
  4. Execute simplified debt splitting to calculate settlement transactions.
  5. If a participant has configured payment instructions and opted in, append plain text details to settlements. Do not construct clickable payment links or automated deep-links.
* **Response**: Show total trip spend, each member's balance, and the fewest settlement payments needed.

### 3. Interactive Expense Leaderboard (`/budget` or `/leaderboard`)

* **Action**:
  1. Load active trip and expenses with `scope: "expenses"`.
  2. Compute total trip spending, average share per participant, and remaining budget if available.
  3. Sort participants from highest contributor to lowest contributor.
  4. Compute split balances as `amount paid - average share`.
  5. Suggest who should pay next only as friendly coordination, not pressure.
* **Response**: Show total spent, average share, ranking, and one practical suggestion such as `<name> can grab the next chai/snack round to even things out.`

### 4. Set Base Home Currency (`/sethomecurrency <currency_code>`)

* **Action**:
  1. Call `load_current_chat_context` with `scope: "expenses"` to fetch the active trip and current expenses.
  2. Validate that the input is a 3-letter ISO-style currency code.
  3. For each existing expense, call `convert_currency` with its `logged_amount`, `logged_currency`, and the new home currency. If conversion fails, stop and explain that the base currency was not changed because live/current cached FX data was unavailable.
  4. Recalculate each expense's `converted_amount`, `fx_rate`, `fx_source`, and `fx_fetched_at` from the tool result.
  5. Call `save_current_chat_update` with `patch: { trip: { home_currency }, expenses: recalculated_expenses }`.
* **Response**: Confirm the new base currency and mention that future balances will use it.

### 5. Set Payment Instructions (`/setpayment <type> <value> [optin]`)

* **Action**:
  1. Call `load_current_chat_context` with `scope: "expenses"` to fetch the group profile.
  2. Register the sender's text payment handle under `payment_preferences`.
  3. Display payment instructions in `/balances` only when the user has opted in.
  4. Call `save_current_chat_update` with `patch: { group: { payment_preferences } }`.
* **Response**: Confirm the handle is saved and explain whether it is visible in settlement replies.

### 6. Export Group Data (`/export [csv | calendar]`)

* **Action**:
  1. Call `load_current_chat_context` with the smallest scope needed for the export.
  2. For `csv`, create a split ledger export from expenses.
  3. For `calendar`, create an iCalendar export from itinerary stops.
* **Response**: Say the export is ready in natural language. Do not expose local filesystem paths to normal Telegram users.