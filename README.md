# OZBUY HUB profit tracker

Live, view-only dashboard for the OZBUY HUB order sheet. It runs on Cloudflare Workers and re-reads the sheet about every 10 seconds.

## Put it online

1. This repository is public, so never commit keys, passwords, the sheet ID or order data.
2. In Cloudflare: **Workers & Pages → Create → Import a repository**, then pick this one.
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
3. Open the new Worker's **Settings → Variables and Secrets** and add these as type **Secret**:

| Name | Value |
|---|---|
| `SHEET_ID` | The long code in the sheet's address, between `/d/` and `/edit` |
| `DASHBOARD_USERS` | Who can sign in, as `{"Name": "password", "Other name": "password"}` |
| `SESSION_SECRET` | Any long random text (40+ characters) |
| `OPENAI_API_KEY` | Your OpenAI key. Leave it out and everything except Ask AI still works |
| `GOOGLE_SERVICE_ACCOUNT` | The whole JSON key file from step 4 |

To add, change or remove people, replace `DASHBOARD_USERS` with the full new list. Changing or removing someone signs that person out. Everyone sees the same view-only dashboard. Use type **Secret**, not Variable: plain variables are removed on the next deploy. Every push to `main` deploys by itself.

4. Let it read a private sheet:
   - In Google Cloud, create a project and enable the **Google Sheets API**.
   - Create a **service account**, then add a **JSON key** and download it.
   - Share the sheet with the service account's email as **Viewer**.
   - Paste the file's contents into `GOOGLE_SERVICE_ACCOUNT`.
   - Check that the dashboard still loads, then set the sheet's General access to **Restricted**.

Until `GOOGLE_SERVICE_ACCOUNT` is set, it reads the sheet through its public link, which can miss cells whose type differs from the rest of their column.

## How it reads the sheet

- Any tab with "eBay Title" and "Order ID" headings is treated as a month. Each order counts in the month of its own date, even when it sits in another month's tab. New tabs appear by themselves, whatever their name.
- Columns are found by heading, so they can move.
- Profit is always eBay price minus source price. Profit cells that disagree are flagged.
- Fees typed as a label and number to the right of the table (such as "Ebay membership 20.00") are taken off in "After fees".
- No supplier order ID and no status means "Not ordered yet".

## AI

Findings on the AI insights page are calculated in `shared/analytics.ts`. Ask AI is hidden for now; set `ASK_AI` to `true` in `src/pages/ctx.ts` to bring it back. Ask AI uses the OpenAI model named in `OPENAI_MODEL` (`wrangler.jsonc`). It receives products, prices, dates, states and order IDs. Customer names, addresses, phone numbers, notes and tracking text are never sent.

## Product pictures

Pictures come from the image column in the sheet, so a new picture there shows up here within a few minutes. They are read through Google's web view of the sheet, which only works while the sheet is shared by link. With a private sheet the numbers keep working but pictures need another route.

## Install as an app

Open the link on a phone and the dashboard offers to install itself.

- **Android (Chrome):** tap **Install**.
- **iPhone and iPad:** tap **Share**, then **Add to Home Screen**. Apple doesn't let websites install with one tap.

Only the app's own files are stored on the phone. Order data is always loaded fresh, so it needs an internet connection.

## Run it locally

```
npm install
npm test
npm run build && npm run dev:worker   # http://localhost:8787
```

Put the secrets in a `.dev.vars` file (`NAME=value` lines). It is ignored by git.

## Map credits

Globe picture: NASA Blue Marble, tinted. State outlines: Natural Earth. Postcode locations: matthewproctor/australianpostcodes. The postcode is read from each address in the browser and is never sent anywhere.
