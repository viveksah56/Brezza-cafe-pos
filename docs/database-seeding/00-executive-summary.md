# BREZZA-SEED-001 — Executive Summary

**Date:** 2026-12-08  
**Project:** ChiyaPOS (`Brezza_Cafe_Pos_System`)  
**Profile Executed:** `full` (`SEED_RANDOM_SEED=20261208`, `SEED_BATCH_SIZE=500`)  
**Result:** **99 PostgreSQL tables audited, 0 business tables below 100 records, `financialReconciled=true`**

## Key Achievements
1. **Modular Deterministic Seeding System (`backend/src/seeder/`):**
   - Built `seed.config.ts` with 5 profiles (`e2e`, `minimal`, `demo`, `full`, `performance`) and strict production safety guards (`NODE_ENV=production` rejected, production DB URLs rejected, `ALLOW_DEVELOPMENT_SEED=true` required for non-`e2e` runs).
   - Created deterministic UUID (`deterministicUuid`) and Mulberry32 PRNG (`SeededRandom`) utilities so repeated runs are idempotent without overwriting manual dev data.
2. **Full Nepal Café Dataset Populated in PostgreSQL:**
   - **105** tenants (including 100 synthetic Nepal cafés across 10 cities, Starter=50, Growth=30, Pro=15, Custom=5, plus `brezza-demo-cafe` high-volume Pro tenant and 1 empty-state fixture tenant).
   - **187** outlets, **836** users (including all `.example.test` and canonical `.gmail.com` E2E accounts), **386** devices, **3,095** menu items, **5,030** customers, **20,111** orders, **60,302** order items, **18,009** payments, **513** refunds, **3,143** shifts, **19,926** stock movements, **2,066** expenses, **1,200** SaaS invoices, **500** support cases, and **100,528** audit logs.
3. **High-Volume Demo Tenant (`brezza-demo-cafe`):**
   - Populated with **>= 5** outlets, **>= 100** staff, **>= 150** menu items, **>= 1,000** customers, **>= 5,000** orders, and **>= 20,000** audit logs.
