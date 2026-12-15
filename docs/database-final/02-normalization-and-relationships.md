# 02 — Normalization & Relationships

- Domain models follow 3NF across core operational entities (`tenants`, `outlets`, `users`, `menu_items`, `cafe_orders`, `order_items`, `order_item_modifiers`, `payments`, `payment_allocations`, `refunds`, `stock_movements`, `customers`, `loyalty_accounts`, `customer_credit_accounts`).
- Intentional denormalization is preserved strictly for immutable point-in-time snapshots (invoice/order line prices, VAT rates, recipe costing snapshots, payment merchant/environment context, audit log payloads).
- `263` foreign keys enforce referential integrity across tenant, outlet, order, payment, inventory, and CRM relationships.
