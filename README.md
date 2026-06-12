# Stellar PayLink SDK

**Open-source Stellar payment links, invoices, QR codes, and checkout pages — like Stripe Payment Links, built for Stellar.**

Generate XLM and USDC payment links in seconds. Share a link or QR code. The payer connects their Stellar wallet and pays — no custodians, no fees, no account required.

---

## Why Stellar PayLink SDK?

Stellar is one of the fastest, cheapest payment networks in the world — but there's no standard, open-source tool for generating shareable payment links or invoices the way Stripe does for traditional payments.

This project fills that gap:

- **Developers** can embed Stellar payment links in any app using the TypeScript SDK
- **Freelancers** can generate professional invoices paid in XLM or USDC
- **Merchants** can add a checkout link to their store without a custodian
- **Communities** can share donation links or membership payment requests
- **Open-source projects** can accept XLM or USDC from supporters worldwide

---

## What's built

| Part | What it contains |
|------|-----------------|
| **Part 1 — SDK** | TypeScript SDK: `createPayLink`, `parsePayLink`, `createInvoice`, validation, types |
| **Part 2 — Frontend** | Next.js app: landing, create, invoice, checkout, success, dashboard pages |
| **Part 3 — Stellar** | Wallet (Freighter), transaction builder, payment sender, explorer links |
| **Part 4 — Docs & Contributing** | README, CONTRIBUTING, issue templates, GitHub Actions |

---

## Quick start

### Run locally

```bash
git clone https://github.com/Immex171/Stellar-PayLink-SDK
cd stellar-paylink-sdk

# Install all workspace dependencies
npm install

# Copy env vars
cp .env.example apps/web/.env.local

# Start the frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

### Use the SDK

```bash
npm install @stellar-paylink/sdk
```

```typescript
import { createPayLink, buildAsset, USDC_ISSUER_TESTNET } from '@stellar-paylink/sdk';

// XLM payment link
const { url } = createPayLink({
  recipient: 'GDQP2KPQGKIHYJGXNUIYOMHARUARCA7DJT5FO2FFOOKY3B2WSQHG4W37',
  amount: '50',
  memo: 'invoice-001',
  description: 'Freelance work',
});

// USDC payment link
const { url: usdcUrl } = createPayLink({
  recipient: 'GDQP2KPQGKIHYJGXNUIYOMHARUARCA7DJT5FO2FFOOKY3B2WSQHG4W37',
  amount: '100',
  asset: buildAsset('USDC', USDC_ISSUER_TESTNET),
  expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
});

// Invoice
import { createInvoice } from '@stellar-paylink/sdk';

const { invoice, url: invoiceUrl } = createInvoice({
  title: 'Website Redesign',
  recipient: 'GDQP2KPQGKIHYJGXNUIYOMHARUARCA7DJT5FO2FFOOKY3B2WSQHG4W37',
  amount: '1500',
  customerEmail: 'alice@example.com',
  dueDate: new Date('2025-07-01'),
});
```

---

## Repo structure

```
stellar-paylink-sdk/
  packages/
    sdk/              ← Core TypeScript SDK (@stellar-paylink/sdk)
      src/
        createPayLink.ts
        parsePayLink.ts
        validatePayLink.ts
        invoice.ts
        types.ts
        utils.ts
        constants.ts
        index.ts
      tests/
      examples/

  apps/
    web/              ← Next.js frontend
      app/
        page.tsx            ← Landing page
        create/page.tsx     ← Create payment link
        invoice/page.tsx    ← Create invoice
        pay/[id]/page.tsx   ← Public checkout
        success/page.tsx    ← Payment success
        dashboard/page.tsx  ← Dashboard
      components/
      hooks/
      lib/stellar/    ← Stellar integration (wallet, tx, explorer)
      types/

  docs/
    SDK.md
    PAYMENT_FLOW.md
    NEXTJS_INTEGRATION.md
    FRONTEND.md
    TESTNET_SETUP.md
    SECURITY.md
    ROADMAP.md

  .github/
    ISSUE_TEMPLATE/
    workflows/
```

---

## Run tests

```bash
# SDK unit tests
cd packages/sdk
npm test

# With coverage
npm test -- --coverage
```

**84 tests pass** covering:
- Payment link generation and URL encoding
- Payment link parsing and round-trips
- Validation (address, amount, memo, expiry, asset)
- Invoice creation and metadata
- Utility functions

---

## Docs

- [SDK Reference](docs/SDK.md)
- [Payment Flow](docs/PAYMENT_FLOW.md)
- [Next.js Integration Guide](docs/NEXTJS_INTEGRATION.md)
- [Testnet Setup](docs/TESTNET_SETUP.md)
- [Security](docs/SECURITY.md)
- [Roadmap](docs/ROADMAP.md)

---

## How the payment flow works

1. **Creator** enters wallet address, amount, asset → SDK generates a payment link + QR code
2. **Payer** opens the link → checkout page shows recipient, amount, memo
3. **Payer** clicks "Connect Stellar Wallet" → Freighter extension prompts for access
4. **Payer** clicks "Pay" → SDK builds a Stellar transaction, Freighter prompts to sign
5. **Transaction** is submitted to Stellar testnet → hash returned
6. **Success page** shows confirmation + link to Stellar Explorer

---

## Screenshots / Demo

> Demo GIF placeholder — see `/apps/web` to run the frontend locally.

---

## Contributing

We welcome contributions at all skill levels. See [CONTRIBUTING.md](CONTRIBUTING.md) to get started.

**Good first issues:**
- [ ] Add loading state to checkout page wallet connect button
- [ ] Improve landing page copy
- [ ] Add copy-to-clipboard to dashboard transaction hashes
- [ ] Add empty state to dashboard
- [ ] Add QR code download button
- [ ] Improve README setup guide

**Advanced issues:**
- [ ] Add USDC mainnet payment support
- [ ] Add custom Stellar asset support
- [ ] Add webhook support for payment confirmations
- [ ] Add recurring payment links
- [ ] Add payment analytics dashboard
- [ ] Add hosted checkout theme customization

---

## Tech stack

| Layer | Tech |
|-------|------|
| SDK | TypeScript, Stellar SDK |
| Frontend | Next.js 14, React 18, Tailwind CSS |
| Wallet | Freighter (browser extension) |
| Payments | Stellar testnet / mainnet via Horizon API |
| QR codes | qrcode.react |
| Icons | lucide-react |
| Tests | Jest, ts-jest |

---

## License

MIT — [LICENSE](LICENSE)

---

## Acknowledgements

Built on top of the [Stellar SDK](https://github.com/stellar/js-stellar-sdk) and the [Stellar network](https://stellar.org).
