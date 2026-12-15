# Phase 2 Baseline Inventory

**Date:** 2026-12-07  
**Repository:** `Brezza_Cafe_Pos_System` (`backend/` + `frontend/`)

## 1. Installed Versions
- **Backend:** Express `^5.3.0`, Prisma `^7.10.1` (`@prisma/client`, `@prisma/adapter-pg`), `pg ^8.23.1`, `zod ^4.6.7`, `typescript ^7.0.2`, `tsx ^4.23.15`
- **Frontend:** React `^19.3.1`, Vite `^8.4.0`, Tailwind CSS `^4.3.5`, `@tanstack/react-query ^5.108.6`, `axios ^1.22.0`, `react-router-dom ^7.18.7`

## 2. Reproduced Baseline Findings
1. `backend/src/modules/order/services/pos.service.ts` previously trusted `item.priceNpr` and client-supplied item names, used `Math.round` on `Number` values, and used `cafeOrder.count() + 1` for order numbering.
2. `backend/src/modules/order/schema/pos.schema.ts` accepted `name` and `priceNpr` on `POST /api/v1/pos/orders`.
3. `backend/prisma/schema/pos_operations.prisma` stored `subtotalNpr`, `discountNpr`, `vatNpr`, `totalNpr`, and `Shift` cash fields as integer `Int` NPR.
4. `frontend/src/features/pos/pages/pos-terminal-page.tsx` and `tables-page.tsx` contained hardcoded `QUICK_MENU` / `TABLE_ITEMS` arrays.
5. `POST /api/v1/pos/orders/:slug/pay` marked orders `paid` on method selection (previously guarded only in `NODE_ENV=production`).
