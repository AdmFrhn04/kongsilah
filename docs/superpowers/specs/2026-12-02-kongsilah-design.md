# KongsiLah — design (ILMUcode: Jom Bina, Team GB)

## Intent and why
Irham, a friend of the team, usually pays first: food with friends, the weekly badminton court, shared shopping. He then loses time working out who owes what and chasing people on WhatsApp. KongsiLah turns that into: enter the bill once, share one link, everyone sees their exact amount and Irham's DuitNow QR, taps "I've paid", and Irham confirms each one with a single tap.

It is inspired by MakanSplit (food-only, receipt scan + DuitNow QR) but works for **any** shared expense: food, court booking, shopping, trips, utilities, others.

**Success** = by 8 Dec 12pm: live link, GitHub repo with 1–7 Dec commits, 2-min demo, and real proof that Irham and his friends used it (screenshots of real bills, a quote from Irham).

## Goals
- Irham can create and share a split in under 60 seconds on his phone.
- Friends need **no install and no login**: open the WhatsApp link, tap their name, pay, mark paid.
- Works for every category, with the split modes real bills need.
- The badminton routine (same group, every week) is one tap.
- Looks polished and friendly on a phone; usable in Bahasa Melayu or English.

## Non-goals
- Moving money inside the app (no payment gateway; people pay with their own banking app).
- User accounts / passwords.
- Native app store release.
- Points/rewards like MakanSplit (we can't fund real rewards).

## Anti-goals (failure even if it "works")
- Any feature that is visibly broken in the demo. Every shipped feature must work; unfinished ones get cut, not shown.
- Friends being asked to sign up or install something.
- Amounts that are off by a sen (rounding must always add up to the bill total).

## Constraints
- Build week 1–7 Dec; submission 8 Dec 12pm. Irham must be using it by ~5 Dec.
- Free hosting only: GitHub Pages (static). No backend.
- Team must push commits to their own GitHub between 1 and 7 Dec.
- The team owns the GitHub account; Claude cannot create accounts for them.

## Approaches considered
1. **Web app shared by WhatsApp link — chosen.** First planned with Supabase + Vercel; on 2 Dec the team chose the GitHub-Pages-only variant (data in the link, WhatsApp confirm) to save setup time. Trade-off: no automatic live status.
2. Native Flutter app — dropped: install friction, no store release in 6 days.
3. Web app with no database — dropped: friends can't mark themselves paid, weaker time-saving story.

## Decided (by the team)
- Option 1; real user is Irham; he is usually the payer who chases friends.
- **Update 2 Dec:** no Supabase/Vercel. Host on **GitHub Pages** only, with no database: split data travels inside the share link (Option A).
- Any category, not only food; many features; very user-friendly UI.

## Design

### Screens
1. **Home (Irham's device)** — big "+ New split" button, active splits with progress ("3/5 paid · RM24 outstanding"), saved groups, quick "This week's court" card.
2. **New split wizard** (4 short steps, one screen each):
   - *What*: category chips (🍜 Food, 🏸 Court, 🛍️ Shopping, ✈️ Trip, 💡 Bills, ✨ Other), title, date, payer.
   - *Who*: pick a saved group or type names; add/remove people quickly.
   - *How much*: split mode tabs — **Equal**, **By item** (add items, tap who shared each), **Exact amounts**, **Shares** (e.g. 2 hours vs 1 hour of court). Toggles for SST 6%/8% and service charge 10% (custom %), plus discount/rounding. Optional **receipt scan** fills items.
   - *Review*: per-person breakdown that always sums to the total, then **Create & share**.
3. **Share sheet** — copy link, "Share to WhatsApp" with a pre-written message listing each person's amount.
4. **Friend view** (the shared link) — "Who are you?" name buttons → their amount, item breakdown, payer's DuitNow QR (download / long-press to save), bank details if given, **"I've paid"** button (optional proof photo). Confetti when the last person pays.
5. **Split detail (Irham)** — list of who paid / who hasn't, "Remind" button per person (opens WhatsApp with a polite reminder text), mark someone paid manually (cash), edit / delete.
6. **Groups** — e.g. "Badminton Geng": members, payer's DuitNow QR saved once, a **session template** (court name, price per hour, hours). "New session" = pick who came → split created and shared in two taps.
7. **Balances** (per group) — running "who owes who" across all unpaid splits, simplified into the fewest transfers (e.g. 6 debts → 3 transfers).
8. **Stats** — spending by category and by month for this device's splits.
9. **Settings** — language BM/EN, dark mode, my name + DuitNow QR + bank details (saved once, reused).

### Data (Option A — no database)
- **Share link carries the split**: the split (title, category, payer, payer bank/DuitNow QR text, people, items, charges, shares) is JSON-compressed (lz-string) into the URL hash `#/s/<data>`. Hash data is never sent to any server.
- The payer's DuitNow QR is stored as its decoded **QR payload text** (decoded in-browser with jsQR from his uploaded screenshot) and redrawn as a QR in the friend view, so it fits in the link.
- **Marking paid**: friend taps "Dah bayar ✅" → WhatsApp opens to the payer's number with a message that contains a **confirm link** `#/c/<splitId>/<personId>`. When the payer opens it on his phone, that person is marked paid in his local data. The payer can also tick people manually (cash).
- **On Irham's phone** (localStorage): splits, payment status, groups, profile. Export/import backup as a JSON file.
- The data layer sits behind one module so a live database can be added later without rewriting screens.

### Money rules
- All arithmetic in sen (integers). Service charge applied before SST (Malaysian receipt convention), both configurable. Leftover sen from rounding are distributed one sen at a time so shares always sum to the exact total.

### Stack
React + TypeScript + Vite, Tailwind CSS, hash-based routing, lz-string, qrcode + jsQR, installable PWA. Hosting on GitHub Pages via a GitHub Actions workflow.

## Build order (cut from the bottom if time runs short)
- **Phase 1 (by 4 Dec) — core:** wizard with all four split modes + SST/service, share via WhatsApp, friend view with DuitNow QR + "Dah bayar" confirm flow, status + reminders, saved profile.
- **Phase 2 (by 5 Dec):** groups + one-tap weekly court session, balances with debt simplification, BM/EN, dark mode, history, stats, PWA install.
- **Phase 3 (stretch):** receipt scan (in-browser OCR, results editable), friend proof photo, **DuitNow QR with the amount pre-filled** per friend (falls back to the plain QR if Irham's bank app rejects it — must be tested with his real QR before demoing).

## Left to the builder
- Exact visual style (Claude's call: bright, friendly, Malaysian flavour, mobile-first, big tap targets).
- Name "KongsiLah" is Claude's working name; the team can rename.
- Wording of WhatsApp messages (BM default, casual-polite).

## Team to-do outside the code
- Create empty GitHub repo `kongsilah` under AdmFrhn04; Claude pushes and enables Pages.
- Get Irham using it on real bills from ~5 Dec; collect screenshots and a quote.
- Record the 2-minute demo (script to be drafted).
