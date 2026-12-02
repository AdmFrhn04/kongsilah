# KongsiLah Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A mobile-first bill-splitting web app for any category, shared by WhatsApp link, hosted on GitHub Pages with no backend.

**Architecture:** Static React SPA with hash routing. Pure logic (money, link encoding, debts, DuitNow, receipt parsing, messages) lives in `src/lib` with unit tests. The payer's data lives in localStorage behind `src/lib/store.ts`; a split travels to friends inside the URL hash.

**Tech Stack:** Vite + React 18 + TypeScript, Tailwind CSS v3, react-router-dom (HashRouter), lz-string, qrcode, jsqr, tesseract.js (lazy), canvas-confetti, vitest.

**Spec:** `docs/superpowers/specs/2026-12-02-kongsilah-design.md`

## Global Constraints
- All money is integer sen; shares must sum exactly to the split total.
- Service charge applied before SST; SST options 0/6/8 %, service 0/5/10 % or custom.
- Friends never need login or install; friend view works from the link alone.
- `vite.config` `base: './'`; HashRouter only (GitHub Pages has no SPA fallback).
- Every user-visible string goes through `t()` with BM (default) and EN.
- Values from links/images are untrusted: render as text, never as HTML.

## Review Focus
1. Bill with 3 people and RM10.00 equal → 3.34/3.33/3.33 (sum exact) — test in Task 1.
2. Friend opens a link that is truncated or corrupted → friendly "link rosak" screen, no crash — test in Task 2.
3. Confirm link opened on a phone that doesn't have the split → clear message, no crash — handled in Task 6 (`markPaidFromLink` returns `'not-found'`), test in Task 3.
4. Item with nobody ticked → blocks "Next" with message; not silently dropped — `validateSplit` test in Task 1.
5. localStorage full/blocked (private mode) → app still works in memory, warns once — test in Task 3.

---

### Task 1: Types + money engine
**Files:** Create `src/lib/types.ts`, `src/lib/money.ts`, Test `src/lib/money.test.ts`
**Interfaces — Produces:**
- `type Category = 'food'|'court'|'shopping'|'trip'|'bills'|'other'`
- `type SplitMode = 'equal'|'items'|'exact'|'shares'`
- `interface Person { id: string; name: string; phone?: string }`
- `interface Item { id: string; name: string; priceSen: number; sharedBy: string[] }`
- `interface Charges { servicePct: number; sstPct: number; discountSen: number }`
- `interface Split { v: 1; id: string; title: string; category: Category; date: string; payerId: string; payerName: string; payerPhone?: string; payerQr?: string; payerBank?: string; people: Person[]; mode: SplitMode; amountSen: number; items: Item[]; exact: Record<string, number>; weights: Record<string, number>; charges: Charges; groupId?: string; note?: string }`
- `toSen(input: string): number | null`, `fmtRM(sen: number): string` ("RM12.50")
- `allocate(totalSen: number, weights: number[]): number[]` (largest remainder, sums exactly)
- `computeBreakdown(s: Split): { subtotalSen; serviceSen; sstSen; discountSen; totalSen; perPerson: Record<string, { baseSen; chargesSen; totalSen; items: {name; sen}[] }> }`
- `validateSplit(s: Split): string[]` (i18n keys of problems)

- [ ] Tests: `allocate(1000,[1,1,1])` → `[334,333,333]`; `allocate(0,[1,1])` → `[0,0]`; equal RM100 4 people service 10 % SST 6 % → total 11660 (10000 → +1000 service → +660 SST) and perPerson sums to total; items mode: item RM9 shared by A,B + item RM5 for A → A base 950, B base 450; exact mode sums; shares 2:1 of RM30 → 2000/1000; discount 500 on RM50 equal 2 → 2250 each; `validateSplit` flags item with empty `sharedBy` (`err.itemNobody`), no people (`err.noPeople`), zero total (`err.zero`); `toSen('12.5')`=1250, `toSen('abc')`=null.
- [ ] Run `npx vitest run src/lib/money.test.ts` → FAIL, implement, → PASS. Commit.

### Task 2: Link codec + WhatsApp messages
**Files:** `src/lib/link.ts`, `src/lib/whatsapp.ts`, tests alongside.
**Produces:** `encodeSplit(s: Split): string`, `decodeSplit(data: string): Split | null`, `shareUrl(s): string` (`location.origin+pathname+'#/s/'+data`), `confirmUrl(splitId, personId): string` (`#/c/<id>/<pid>`), `waLink(phone: string|undefined, text: string): string` (wa.me, phone normalised `01x…`→`601x…`), `shareMessage(s, breakdown, lang)`, `paidMessage(s, person, amountSen, lang)` (includes confirmUrl), `reminderMessage(s, person, amountSen, lang)`.
- [ ] Tests: roundtrip equality; `decodeSplit('garbage')` → null; decoded object missing `people` → null; `waLink('012-345 6789','hi')` → `https://wa.me/60123456789?text=hi`; paidMessage contains `#/c/`; link for 6 people + 8 items + 150-char QR < 2000 chars. Commit.

### Task 3: Store (localStorage)
**Files:** `src/lib/store.ts`, test.
**Produces:** `interface Profile { name; phone?; bank?; qr?; lang: 'ms'|'en'; dark: boolean }`, `interface Group { id; name; emoji; members: Person[]; template?: { title; venue?; pricePerHourSen; hours } }`, `interface SavedSplit { split: Split; paid: Record<string, number /*ts*/>; createdAt: number }`; hook `useStore()` returning `{ profile, splits, groups, saveProfile, upsertSplit, deleteSplit, setPaid(splitId, personId, paid:boolean), markPaidFromLink(splitId, personId): 'ok'|'already'|'not-found', upsertGroup, deleteGroup, exportJson(): string, importJson(json): boolean }`. Uses `useSyncExternalStore`; storage failure falls back to memory and sets `storageWarning`.
- [ ] Tests: markPaidFromLink not-found / ok / already; import of invalid JSON returns false and keeps data; storage throwing → still works. Commit.

### Task 4: Debts + DuitNow + receipt parser
**Files:** `src/lib/debts.ts`, `src/lib/duitnow.ts`, `src/lib/receipt.ts`, tests.
**Produces:** `groupBalances(saved: SavedSplit[]): Record<string /*name key*/, number>` (positive = is owed), `simplifyDebts(bal): {from; to; sen}[]` (greedy max-creditor/max-debtor); `crc16(str): string` (CCITT-FALSE, 4 hex upper), `withAmount(payload, sen): string | null` (EMV TLV: set tag 01→"12", insert/replace tag 54 with `x.xx`, recompute tag 63; null if not valid EMV), `decodeQrFile(file: File): Promise<string|null>` (jsQR on canvas); `parseReceipt(text): { name; priceSen }[]` (lines ending in a price, skip TOTAL/SUBTOTAL/TAX/SST/SERVICE/CHANGE/CASH).
- [ ] Tests: simplify A owes B 10, B owes C 10 → one transfer A→C 10; crc16('123456789')='29B1'; withAmount on a sample payload keeps CRC valid & contains `5404` + amount; parseReceipt picks "Nasi Lemak 8.50" and skips "TOTAL 20.00". Commit.

### Task 5: App shell, i18n, design system
**Files:** `index.html`, `src/main.tsx`, `src/App.tsx`, `src/i18n.ts`, `src/index.css`, `src/components/*` (Layout with bottom nav, Button, Card, CategoryIcon, Avatar, MoneyInput, QR, EmptyState, Sheet), `public/manifest.webmanifest`, `public/sw.js`, icons.
Routes: `/` Home, `/new` wizard, `/split/:id`, `/s/:data` friend view, `/c/:id/:pid` confirm, `/groups`, `/groups/:id`, `/stats`, `/settings`. Friend view and confirm hide bottom nav.
- [ ] `npm run build` passes; visually check in headless browser at 390×844. Commit.

### Task 6: Screens — wizard, share, detail, friend view, confirm
Wizard steps What/Who/How much/Review using `computeBreakdown` + `validateSplit`; Share sheet (copy, WhatsApp, native share); Split detail (status, remind, toggle paid, duplicate, delete); Friend view (pick name → amount, items, QR with amount via `withAmount` fallback to raw, bank, "Dah bayar ✅" → `paidMessage`; confetti); Confirm screen. Commit per screen.

### Task 7: Groups, weekly session, balances, stats, settings
Groups CRUD; template; "Sesi baru" → attendees (+hours) → creates split (court, equal or shares) → share sheet; group balances + simplified transfers; Stats (by category, by month, bars in CSS); Settings (profile, QR upload → `decodeQrFile`, language, dark mode, export/import). Commit.

### Task 8: Receipt scan
Lazy `import('tesseract.js')` in wizard items step; show progress; parsed items appended and editable. Commit.

### Task 9: Deploy + verify
GitHub Actions workflow `.github/workflows/deploy.yml` (build → Pages). README with pitch, features, screenshots, how to run. End-to-end check in a browser: create split → open share link in fresh profile → pay → confirm link marks paid.
