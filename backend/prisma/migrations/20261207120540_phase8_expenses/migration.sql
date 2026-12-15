-- CreateEnum
CREATE TYPE "ExpenseStatus" AS ENUM ('draft', 'approved', 'rejected', 'paid', 'reversed');

-- CreateTable
CREATE TABLE "expense_categories" (
    "category_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "description" VARCHAR(255),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "expense_categories_pkey" PRIMARY KEY ("category_id")
);

-- CreateTable
CREATE TABLE "expenses" (
    "expense_id" UUID NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "description" VARCHAR(255) NOT NULL,
    "amount_paisa" BIGINT NOT NULL,
    "expense_date" TIMESTAMP(3) NOT NULL,
    "payment_method" VARCHAR(40) NOT NULL DEFAULT 'cash',
    "payee" VARCHAR(120),
    "notes" VARCHAR(500),
    "status" "ExpenseStatus" NOT NULL DEFAULT 'draft',
    "created_by_id" UUID NOT NULL,
    "approved_by_id" UUID,
    "approved_at" TIMESTAMP(3),
    "paid_at" TIMESTAMP(3),
    "reversed_at" TIMESTAMP(3),
    "reversal_reason" VARCHAR(255),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "expenses_pkey" PRIMARY KEY ("expense_id")
);

-- CreateIndex
CREATE INDEX "expense_categories_tenant_id_is_active_idx" ON "expense_categories"("tenant_id", "is_active");
CREATE UNIQUE INDEX "expense_categories_tenant_id_name_key" ON "expense_categories"("tenant_id", "name");
CREATE UNIQUE INDEX "expense_categories_tenant_id_category_id_key" ON "expense_categories"("tenant_id", "category_id");

CREATE UNIQUE INDEX "expenses_slug_key" ON "expenses"("slug");
CREATE INDEX "expenses_tenant_id_outlet_id_expense_date_idx" ON "expenses"("tenant_id", "outlet_id", "expense_date");
CREATE INDEX "expenses_tenant_id_status_idx" ON "expenses"("tenant_id", "status");
CREATE UNIQUE INDEX "expenses_tenant_id_expense_id_key" ON "expenses"("tenant_id", "expense_id");

-- AddForeignKey
ALTER TABLE "expense_categories" ADD CONSTRAINT "expense_categories_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "expenses" ADD CONSTRAINT "expenses_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "expenses" ADD CONSTRAINT "expenses_tenant_outlet_fk"
  FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "outlets"("tenant_id", "outletId") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "expenses" ADD CONSTRAINT "expenses_tenant_category_fk"
  FOREIGN KEY ("tenant_id", "category_id") REFERENCES "expense_categories"("tenant_id", "category_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "expenses" ADD CONSTRAINT "expenses_tenant_creator_fk"
  FOREIGN KEY ("tenant_id", "created_by_id") REFERENCES "users"("tenant_id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "expenses" ADD CONSTRAINT "expenses_tenant_approver_fk"
  FOREIGN KEY ("tenant_id", "approved_by_id") REFERENCES "users"("tenant_id", "userId") ON DELETE SET NULL ON UPDATE CASCADE;

-- Enable and FORCE Row-Level Security on expense_categories and expenses
DO $$
DECLARE
  t text;
  expense_tables text[] := ARRAY['expense_categories', 'expenses'];
BEGIN
  FOREACH t IN ARRAY expense_tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY;', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', t || '_tenant_isolation', t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL USING (tenant_id = NULLIF(current_setting(''app.tenant_id'', true), '''')::uuid) WITH CHECK (tenant_id = NULLIF(current_setting(''app.tenant_id'', true), '''')::uuid);',
      t || '_tenant_isolation',
      t
    );
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO chiyapos_runtime;', t);
  END LOOP;
END
$$;
