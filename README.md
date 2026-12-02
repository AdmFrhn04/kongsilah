# 🧾 KongsiLah

**Split any bill with friends: one link, everyone pays their own share.**

## Who it's for

**Irham**, our friend, is always the one who pays first: mamak after class, the weekly badminton court, house groceries. Then he spends ages working out who owes what and chasing everyone in the WhatsApp group.

With KongsiLah, Irham enters the bill once and sends one link. Each friend taps their name, sees exactly what they owe, scans his DuitNow QR (with the amount already filled in), and taps **"Dah bayar ✅"**. Irham gets a WhatsApp message and confirms it with one tap.

## Features

| | |
|---|---|
| 🍜🏸🛍️✈️💡 **Any category** | Food, court booking, shopping, trips, utilities, and anything else |
| ➗ **5 ways to split** | Equally, by percentage, by item (tick who had what), exact amounts, or by shares (e.g. hours played) |
| 🧮 **Malaysian receipts** | Service charge and SST (6%/8%) worked out automatically; every sen adds up to the exact total |
| 📷 **Receipt scan** | Snap the receipt and items are filled in (runs on your phone, so no data is uploaded) |
| 💳 **DuitNow QR with amount** | Each friend gets a QR with their exact amount pre-filled, plus a fallback to the original QR |
| 🔗 **No login, no install** | Friends just open the WhatsApp link |
| ✅ **One-tap confirm** | "Dah bayar" sends the payer a WhatsApp message with a confirm link |
| ✅ **Payment tracking** | Paid / pending / overdue badge and paid time for every person; share the full status list to the group |
| 📅 **Due dates** | Optional pay-by date; overdue bills are flagged and reminders mention the date |
| 🔔 **Reminders** | Polite WhatsApp reminder for each friend, or for everyone at once |
| 🏸 **Weekly sessions** | Save "Badminton Geng" with court price per hour; each new session takes two taps |
| 🤝 **Who owes who** | Unpaid debts across all of a group's bills, simplified into the fewest transfers |
| 📊 **Stats dashboard** | Spending-over-time chart (this month / 3 months / all), my share, outstanding, by category, group spending history, time saved, fastest-payer leaderboard |
| 🧪 **Demo data** | One tap loads sample data (made-up names) so anyone can explore every feature; one tap removes it |
| 🌏 **BM / English**, 🌙 **dark mode**, 📱 **installable (PWA)**, 💾 **backup & restore** | |

## How it works (no server)

- The split travels **inside the share link** (compressed), so there's no database and nothing to go down.
- The payer's splits, groups and profile are stored on their own phone (localStorage).
- Hosted free on **GitHub Pages**; the GitHub Actions workflow tests, builds and deploys on every push.

## Tech

React 18 + TypeScript + Vite, Tailwind CSS, lz-string, qrcode + jsQR, tesseract.js, Vitest.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 46 unit tests: money maths, links, store, debts, DuitNow QR, receipt parser
npm run build
```

## Project layout

```
src/lib/       pure logic with tests (money, link, store, debts, duitnow, receipt, whatsapp)
src/screens/   Home, NewSplit (wizard), SplitDetail, FriendView, Confirm, Groups, Stats, Settings
src/components UI kit, receipt slip, QR, share sheet
```
