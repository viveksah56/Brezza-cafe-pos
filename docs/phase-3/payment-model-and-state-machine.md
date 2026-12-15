# Payment Model & State Machines (`PAY-001`)

## 1. Schema (`backend/prisma/schema/payment.prisma` & `shift.prisma`)
- `MerchantGatewayConfig`, `Bill`, `BillLineAllocation`, `PaymentIntent`, `PaymentAttempt`, `Payment`, `PaymentAllocation`, `PaymentEvent`, `Refund`, `RefundAllocation`, `ReconciliationRun`, `ReconciliationItem`, `PaymentJob`, `CashRegister`, `CashMovement`, `KitchenTicket`, `KitchenTicketLine`, `Receipt`, `PrintJob`.
- Migration: `20261207060000_phase3_payments_shifts_kot_receipts`.

## 2. Intent State Machine (`payment-state-machine.ts`)
- `created` → `initiating` / `pending` / `succeeded` / `failed` / `expired` / `cancelled` / `unknown`
- `initiating` → `pending` / `succeeded` / `failed` / `expired` / `unknown`
- `pending` → `succeeded` / `failed` / `expired` / `cancelled` / `unknown`
- `unknown` → `succeeded` / `failed` / `expired`
- Terminal states: `succeeded`, `failed`, `expired`, `cancelled`.

## 3. Refund State Machine
- `requested` → `approved` / `processing` / `rejected`
- `approved` / `processing` → `succeeded` / `failed` / `unknown`
- `unknown` → `succeeded` / `failed`.
