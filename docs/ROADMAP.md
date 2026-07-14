# Roadmap

## v0.1 — Current (shipped)

- [x] Core TypeScript SDK (`createPayLink`, `parsePayLink`, `createInvoice`, validation)
- [x] TypeScript types for all data structures
- [x] 84 unit tests with full coverage of core SDK
- [x] Next.js frontend with landing, create, invoice, checkout, success, dashboard pages
- [x] Freighter wallet integration
- [x] Stellar testnet XLM payment flow
- [x] QR code generation for every payment link
- [x] Copy-to-clipboard on all shareable links
- [x] Payment status tracking (pending, success, failed, expired)
- [x] Stellar Explorer deep links for confirmed transactions
- [x] Responsive design (mobile-first)

---

## v0.2 — USDC & Custom Assets ✅ shipped

- [x] USDC mainnet payment support (using Circle's issuer address)
- [x] Custom Stellar asset support with automatic trustline detection
- [x] Asset balance display in wallet connect state
- [x] Insufficient balance error with clear remedy

---

## v0.3 — Dashboard & Persistence ✅ shipped

- [x] Optional database backend for saved links and invoices (Prisma + PostgreSQL)
- [x] Real payment history from Horizon API
- [x] Filter and search payment history
- [x] Invoice status updates (mark as paid/cancelled)
- [x] CSV export of transaction history

---

## v0.4 — Webhooks & Automation ✅ shipped

- [x] Webhook support — notify a URL when a payment completes
- [x] Payment link deactivation after single use
- [x] Scheduled link expiry with configurable UTC times
- [x] Webhook signature verification

See [docs/WEBHOOKS.md](WEBHOOKS.md) for the full payload/signature contract.
All three (webhooks, single-use deactivation, and the not-yet-listed manual
invoice status update from v0.3) require `DATABASE_URL` to be set — without
it, links remain payable indefinitely and behave exactly as before.

---

## v0.5 — Recurring Payments & Subscriptions

- [ ] Recurring payment links (weekly, monthly)
- [ ] Subscription management dashboard
- [ ] Payment reminder emails (via customer email on invoice)

---

## v0.6 — Checkout Customization

- [ ] Hosted checkout theme builder (custom colors, logo, brand name)
- [ ] White-label checkout pages
- [ ] Custom domain support for hosted checkouts

---

## v1.0 — Soroban & Smart Contracts

- [ ] Soroban escrow contracts for milestone-based payments
- [ ] Multi-sig payment links
- [ ] On-chain invoice record storage
- [ ] Streaming micropayments support

---

## Ideas welcome

Open a [GitHub Discussion](https://github.com/stellar-paylink/stellar-paylink-sdk/discussions) to propose new features or vote on existing ones.
