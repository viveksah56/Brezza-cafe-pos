# FIN-001 Integer Paisa Monetary Migration Report

**Migration:** `20261207050000_phase2_menu_pricing_orders_expand`

## 1. Conversion Strategy (Expand / Backfill / Validate)
- **Unit:** 1 NPR = 100 paisa (`BIGINT` in PostgreSQL, `BigInt` in Prisma, decimal string in JSON API).
- **Legacy Columns Retained:** `subtotal_npr`, `discount_npr`, `vat_npr`, `total_npr` on `cafe_orders`; `opening_float`, `counted_cash`, `expected_cash` on `shifts` (for backward read compatibility until approved contract migration).
- **Backfill Formula:** `legacy_npr::bigint * 100` for `cafe_orders` and `shifts`.

## 2. New Authoritative Columns
- `cafe_orders`: `subtotal_paisa`, `discount_paisa`, `service_charge_paisa`, `taxable_base_paisa`, `vat_paisa`, `rounding_paisa`, `total_paisa` (`BIGINT NOT NULL DEFAULT 0`).
- `shifts`: `opening_float_paisa`, `counted_cash_paisa`, `expected_cash_paisa` (`BIGINT`).
- `order_items`: `unit_price_paisa`, `modifiers_unit_paisa`, `line_subtotal_paisa`, `line_discount_paisa`, `line_service_charge_paisa`, `line_vat_paisa`, `line_total_paisa` (`BIGINT`).
- `order_item_modifiers`: `price_delta_paisa` (`BIGINT`).
- `menu_items`, `item_variants`, `item_outlet_overrides`, `modifiers`, `price_quotes`: `BIGINT` paisa columns.

## 3. Serialization & Validation
- All `*Paisa` fields are serialized as decimal strings (e.g. `"28000"`) via explicit DTO serializers without monkey-patching `BigInt.prototype`.
- Input schemas reject floats, scientific notation, negative non-signed amounts, and values outside `[-2^63, 2^63 - 1]`.
