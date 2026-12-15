# Phase 2 API Contract (`/api/v1`)

All endpoints return the standardized Phase 1 API envelope (`success`, `statusCode`, `message`, `data`, `errorCode`, `errors`, `meta`, `timestamp`, `path`) with decimal strings for all `*Paisa` fields.

## Menu Endpoints
- `GET /menu/categories`, `POST /menu/categories`, `PATCH /menu/categories/:id`
- `GET /menu/items`, `POST /menu/items`, `GET /menu/items/:id`, `PATCH /menu/items/:id`, `POST /menu/items/:id/archive`
- `POST /menu/items/:id/variants`
- `PUT /menu/items/:id/outlet-overrides/:outletId`
- `GET /menu/modifier-groups`, `POST /menu/modifier-groups`, `PATCH /menu/modifier-groups/:id`, `POST /menu/modifier-groups/:id/modifiers`, `PUT /menu/items/:id/modifier-groups`

## POS & Order Endpoints
- `GET /pos/catalog?outletId=...` — Active outlet-resolved catalog with variants & modifier groups
- `POST /pos/orders/quote` — Server-generated price quote (`quoteId`, `expiresAt`, `catalogVersionHash`, `pricing`)
- `POST /pos/orders` — Idempotent order creation (`Idempotency-Key` / `clientUuid`), strict DTO rejecting client `priceNpr`/`name`/`total`
- `GET /pos/orders` — Scoped paginated order list
- `GET /pos/orders/:id` — Scoped order detail (by `orderId` UUID or `slug`)
- `PATCH /pos/orders/:id` — Versioned unpaid edit (`expectedVersion`, `409 VERSION_CONFLICT`)
- `POST /pos/orders/:id/hold`, `POST /pos/orders/:id/resume`, `POST /pos/orders/:id/confirm`, `POST /pos/orders/:id/cancel`, `POST /pos/orders/:id/void`
- `POST /pos/orders/:slug/pay` — Fails closed with `403 UNVERIFIED_DIGITAL_SETTLEMENT_BLOCKED` until Phase 3.
