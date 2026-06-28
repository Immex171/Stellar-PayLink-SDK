# Stellar PayLink SDK

[English](README.md) | [Español](README.es.md)

**Enlaces de pago, facturas, códigos QR y páginas de checkout open source para Stellar, como Stripe Payment Links, pero construido para Stellar.**

Genera enlaces de pago en XLM y USDC en segundos. Comparte un enlace o un código QR. La persona que paga conecta su wallet de Stellar y paga: sin custodios, sin comisiones y sin necesidad de crear una cuenta.

---

## ¿Por qué Stellar PayLink SDK?

Stellar es una de las redes de pago más rápidas y económicas del mundo, pero no existe una herramienta estándar y open source para generar enlaces de pago o facturas compartibles como hace Stripe con los pagos tradicionales.

Este proyecto cubre ese hueco:

- **Desarrolladores** pueden integrar enlaces de pago de Stellar en cualquier aplicación usando el SDK de TypeScript.
- **Freelancers** pueden generar facturas profesionales pagadas en XLM o USDC.
- **Comercios** pueden añadir un enlace de checkout a su tienda sin usar un custodio.
- **Comunidades** pueden compartir enlaces de donación o solicitudes de pago de membresía.
- **Proyectos open source** pueden aceptar XLM o USDC de colaboradores de todo el mundo.

---

## Qué incluye

| Parte | Qué contiene |
|------|--------------|
| **Parte 1 — SDK** | SDK de TypeScript: `createPayLink`, `parsePayLink`, `createInvoice`, validación y tipos |
| **Parte 2 — Frontend** | Aplicación Next.js: landing, crear, factura, checkout, éxito y dashboard |
| **Parte 3 — Stellar** | Wallet (Freighter), creador de transacciones, envío de pagos y enlaces al explorador |
| **Parte 4 — Docs y contribuciones** | README, CONTRIBUTING, plantillas de issues y GitHub Actions |

---

## Inicio rápido

### Ejecutar localmente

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

Abre [http://localhost:3000](http://localhost:3000).

---

### Usar el SDK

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

## Estructura del repo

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
    FRONTEND.md
    TESTNET_SETUP.md
    SECURITY.md
    ROADMAP.md

  .github/
    ISSUE_TEMPLATE/
    workflows/
```

---

## Ejecutar pruebas

```bash
# SDK unit tests
cd packages/sdk
npm test

# With coverage
npm test -- --coverage
```

**84 pruebas pasan** y cubren:

- Generación de enlaces de pago y codificación de URL.
- Parseo de enlaces de pago y viajes de ida y vuelta.
- Validación de dirección, importe, memo, expiración y activo.
- Creación de facturas y metadatos.
- Funciones de utilidad.

---

## Cómo funciona el flujo de pago

1. **Creador** introduce la dirección de wallet, importe y activo → el SDK genera un enlace de pago y un código QR.
2. **Pagador** abre el enlace → la página de checkout muestra destinatario, importe y memo.
3. **Pagador** hace clic en "Connect Stellar Wallet" → la extensión Freighter solicita acceso.
4. **Pagador** hace clic en "Pay" → el SDK construye una transacción de Stellar y Freighter solicita la firma.
5. **Transacción** se envía a la testnet de Stellar → se devuelve el hash.
6. **Página de éxito** muestra la confirmación y un enlace a Stellar Explorer.

---

## Capturas / demo

> Marcador de posición para GIF de demo: consulta `/apps/web` para ejecutar el frontend localmente.

---

## Contribuir

Damos la bienvenida a contribuciones de todos los niveles. Consulta [CONTRIBUTING.md](CONTRIBUTING.md) para empezar.

**Buenas primeras issues:**

- [ ] Añadir estado de carga al botón de conexión de wallet en la página de checkout.
- [ ] Mejorar el texto de la landing page.
- [ ] Añadir copiar al portapapeles para los hashes de transacción en el dashboard.
- [ ] Añadir estado vacío al dashboard.
- [ ] Añadir botón para descargar el código QR.
- [ ] Mejorar la guía de configuración del README.

**Issues avanzadas:**

- [ ] Añadir soporte de pagos USDC en mainnet.
- [ ] Añadir soporte para activos Stellar personalizados.
- [ ] Añadir webhooks para confirmaciones de pago.
- [ ] Añadir enlaces de pago recurrentes.
- [ ] Añadir dashboard de analítica de pagos.
- [ ] Añadir personalización de tema para el checkout alojado.

---

## Stack técnico

| Capa | Tecnología |
|------|------------|
| SDK | TypeScript, Stellar SDK |
| Frontend | Next.js 14, React 18, Tailwind CSS |
| Wallet | Freighter (extensión de navegador) |
| Pagos | Stellar testnet / mainnet vía Horizon API |
| Códigos QR | qrcode.react |
| Iconos | lucide-react |
| Pruebas | Jest, ts-jest |

---

## Licencia

MIT — [LICENSE](LICENSE)

---

## Agradecimientos

Construido sobre [Stellar SDK](https://github.com/stellar/js-stellar-sdk) y la [red Stellar](https://stellar.org).
