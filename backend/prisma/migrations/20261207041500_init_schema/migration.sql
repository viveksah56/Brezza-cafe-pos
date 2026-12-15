-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "AuditAlertStatus" AS ENUM ('open', 'acknowledged', 'dismissed');

-- CreateEnum
CREATE TYPE "AuditSeverity" AS ENUM ('info', 'notice', 'warning', 'critical');

-- CreateEnum
CREATE TYPE "DevicePlatform" AS ENUM ('android', 'ios', 'web');

-- CreateEnum
CREATE TYPE "DeviceSyncStatus" AS ENUM ('online', 'delayed', 'offline', 'error', 'revoked');

-- CreateEnum
CREATE TYPE "SupportCaseStatus" AS ENUM ('open', 'investigating', 'resolved');

-- CreateEnum
CREATE TYPE "OrderType" AS ENUM ('dine_in', 'takeaway', 'delivery');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('open', 'preparing', 'ready', 'paid', 'voided', 'refunded');

-- CreateEnum
CREATE TYPE "PosPaymentMethod" AS ENUM ('cash', 'fonepay', 'card', 'esewa', 'khalti');

-- CreateEnum
CREATE TYPE "TableStatus" AS ENUM ('available', 'occupied', 'reserved');

-- CreateEnum
CREATE TYPE "SubscriptionPaymentMethod" AS ENUM ('cash', 'fonepay', 'bank_transfer', 'card');

-- CreateEnum
CREATE TYPE "TenantStatus" AS ENUM ('trial', 'active', 'past_due', 'suspended', 'cancelled');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('platform_admin', 'admin', 'owner', 'branch_manager', 'manager', 'cashier', 'barista', 'waiter', 'employee', 'accountant', 'inventory_manager');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('active', 'inactive', 'suspended');

-- CreateTable
CREATE TABLE "audit_alerts" (
    "alertId" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "tenant_id" UUID NOT NULL,
    "rule_id" UUID NOT NULL,
    "event_id" BIGINT NOT NULL,
    "status" "AuditAlertStatus" NOT NULL DEFAULT 'open',
    "acknowledged_by" UUID,
    "acknowledged_at" TIMESTAMPTZ(6),
    "note" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_alerts_pkey" PRIMARY KEY ("alertId")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "auditId" BIGSERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID,
    "user_id" UUID,
    "role" "UserRole",
    "device_id" UUID,
    "app_version" TEXT,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entity_id" UUID,
    "entity_slug" TEXT,
    "before" JSONB,
    "after" JSONB,
    "reason" TEXT,
    "approved_by" UUID,
    "severity" "AuditSeverity" NOT NULL DEFAULT 'info',
    "hash" TEXT,
    "prev_hash" TEXT,
    "device_created_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("auditId")
);

-- CreateTable
CREATE TABLE "audit_rules" (
    "ruleId" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "tenant_id" UUID NOT NULL,
    "rule_type" TEXT NOT NULL,
    "threshold" JSONB NOT NULL,
    "notify_roles" "UserRole"[] DEFAULT ARRAY['owner']::"UserRole"[],
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "audit_rules_pkey" PRIMARY KEY ("ruleId")
);

-- CreateTable
CREATE TABLE "audit_seals" (
    "sealId" BIGSERIAL NOT NULL,
    "tenant_id" UUID NOT NULL,
    "from_event_id" BIGINT NOT NULL,
    "to_event_id" BIGINT NOT NULL,
    "root_hash" TEXT NOT NULL,
    "prev_seal_hash" TEXT,
    "sealed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_seals_pkey" PRIMARY KEY ("sealId")
);

-- CreateTable
CREATE TABLE "devices" (
    "deviceId" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID,
    "name" TEXT NOT NULL,
    "platform" "DevicePlatform" NOT NULL,
    "device_key_hash" TEXT,
    "push_token" TEXT,
    "app_version" TEXT,
    "sync_status" "DeviceSyncStatus" NOT NULL DEFAULT 'offline',
    "last_seen_at" TIMESTAMPTZ(6),
    "last_sync_at" TIMESTAMPTZ(6),
    "last_reported_at" TIMESTAMPTZ(6),
    "pending_orders_count" INTEGER NOT NULL DEFAULT 0,
    "recent_sync_errors" JSONB NOT NULL DEFAULT '[]',
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "devices_pkey" PRIMARY KEY ("deviceId")
);

-- CreateTable
CREATE TABLE "outlets" (
    "outletId" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "tenant_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "vat_rate_bp" INTEGER NOT NULL DEFAULT 1300,
    "service_charge_bp" INTEGER NOT NULL DEFAULT 0,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Kathmandu',
    "version" BIGINT NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "outlets_pkey" PRIMARY KEY ("outletId")
);

-- CreateTable
CREATE TABLE "platform_plans" (
    "plan_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "price_npr" INTEGER NOT NULL,
    "max_branches" INTEGER NOT NULL,
    "max_staff" INTEGER NOT NULL,
    "features" JSONB NOT NULL DEFAULT '[]',
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "platform_plans_pkey" PRIMARY KEY ("plan_id")
);

-- CreateTable
CREATE TABLE "support_cases" (
    "case_id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "tenant_id" UUID NOT NULL,
    "branch_name" TEXT,
    "device_slug" TEXT,
    "issue" TEXT NOT NULL,
    "notes" TEXT,
    "status" "SupportCaseStatus" NOT NULL DEFAULT 'open',
    "session_reason" TEXT,
    "session_expires_at" TIMESTAMPTZ(6),
    "assigned_to_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "support_cases_pkey" PRIMARY KEY ("case_id")
);

-- CreateTable
CREATE TABLE "platform_settings" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "platform_settings_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "cafe_tables" (
    "table_id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL DEFAULT 4,
    "status" "TableStatus" NOT NULL DEFAULT 'available',

    CONSTRAINT "cafe_tables_pkey" PRIMARY KEY ("table_id")
);

-- CreateTable
CREATE TABLE "shifts" (
    "shift_id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "opening_float" INTEGER NOT NULL DEFAULT 0,
    "counted_cash" INTEGER,
    "expected_cash" INTEGER,
    "opened_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_at" TIMESTAMPTZ(6),
    "approved_by_id" UUID,

    CONSTRAINT "shifts_pkey" PRIMARY KEY ("shift_id")
);

-- CreateTable
CREATE TABLE "cafe_orders" (
    "order_id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "table_id" UUID,
    "created_by_id" UUID NOT NULL,
    "order_number" TEXT NOT NULL,
    "order_type" "OrderType" NOT NULL DEFAULT 'dine_in',
    "status" "OrderStatus" NOT NULL DEFAULT 'open',
    "items" JSONB NOT NULL DEFAULT '[]',
    "subtotal_npr" INTEGER NOT NULL DEFAULT 0,
    "discount_npr" INTEGER NOT NULL DEFAULT 0,
    "discount_percent" INTEGER NOT NULL DEFAULT 0,
    "vat_npr" INTEGER NOT NULL DEFAULT 0,
    "total_npr" INTEGER NOT NULL DEFAULT 0,
    "payment_method" "PosPaymentMethod",
    "paid_at" TIMESTAMPTZ(6),
    "refund_reason" TEXT,
    "refunded_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "cafe_orders_pkey" PRIMARY KEY ("order_id")
);

-- CreateTable
CREATE TABLE "rate_limit_buckets" (
    "bucket_key" TEXT NOT NULL,
    "hits" INTEGER NOT NULL DEFAULT 0,
    "window_start" TIMESTAMPTZ(6) NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "rate_limit_buckets_pkey" PRIMARY KEY ("bucket_key")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "tokenId" UUID NOT NULL,
    "family_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "device_id" UUID,
    "token_hash" TEXT NOT NULL,
    "replaced_by_token_id" UUID,
    "reused_at" TIMESTAMPTZ(6),
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("tokenId")
);

-- CreateTable
CREATE TABLE "roles" (
    "roleId" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "tenant_id" UUID,
    "name" TEXT NOT NULL,
    "key" "UserRole" NOT NULL,
    "permissions" JSONB NOT NULL DEFAULT '[]',
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("roleId")
);

-- CreateTable
CREATE TABLE "subscription_payments" (
    "payment_id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "tenant_id" UUID NOT NULL,
    "plan_id" TEXT NOT NULL,
    "amount_npr" INTEGER NOT NULL,
    "payment_method" "SubscriptionPaymentMethod" NOT NULL,
    "reference_no" TEXT,
    "period_start" TIMESTAMPTZ(6) NOT NULL,
    "period_end" TIMESTAMPTZ(6) NOT NULL,
    "notes" TEXT,
    "recorded_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_payments_pkey" PRIMARY KEY ("payment_id")
);

-- CreateTable
CREATE TABLE "tenants" (
    "tenantId" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "pan_vat_no" TEXT,
    "plan_id" TEXT NOT NULL DEFAULT 'starter',
    "status" "TenantStatus" NOT NULL DEFAULT 'trial',
    "trial_ends_at" TIMESTAMPTZ(6),
    "subscription_ends_at" TIMESTAMPTZ(6),
    "settings" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "tenants_pkey" PRIMARY KEY ("tenantId")
);

-- CreateTable
CREATE TABLE "users" (
    "userId" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "role" "UserRole" NOT NULL,
    "role_id" UUID,
    "pin_hash" TEXT,
    "password_hash" TEXT,
    "failed_pin_attempts" INTEGER NOT NULL DEFAULT 0,
    "pin_locked_until" TIMESTAMPTZ(6),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "status" "UserStatus" NOT NULL DEFAULT 'active',
    "deleted_at" TIMESTAMPTZ(6),
    "version" BIGINT NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE UNIQUE INDEX "audit_alerts_slug_key" ON "audit_alerts"("slug");

-- CreateIndex
CREATE INDEX "audit_alerts_tenant_id_status_created_at_idx" ON "audit_alerts"("tenant_id", "status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "audit_logs_slug_key" ON "audit_logs"("slug");

-- CreateIndex
CREATE INDEX "audit_logs_tenant_id_created_at_idx" ON "audit_logs"("tenant_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_tenant_id_entity_entity_id_idx" ON "audit_logs"("tenant_id", "entity", "entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_tenant_id_entity_entity_slug_idx" ON "audit_logs"("tenant_id", "entity", "entity_slug");

-- CreateIndex
CREATE INDEX "audit_logs_tenant_id_action_idx" ON "audit_logs"("tenant_id", "action");

-- CreateIndex
CREATE UNIQUE INDEX "audit_rules_slug_key" ON "audit_rules"("slug");

-- CreateIndex
CREATE INDEX "audit_rules_tenant_id_idx" ON "audit_rules"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "audit_rules_tenant_id_rule_type_key" ON "audit_rules"("tenant_id", "rule_type");

-- CreateIndex
CREATE INDEX "audit_seals_tenant_id_sealed_at_idx" ON "audit_seals"("tenant_id", "sealed_at");

-- CreateIndex
CREATE UNIQUE INDEX "devices_slug_key" ON "devices"("slug");

-- CreateIndex
CREATE INDEX "devices_tenant_id_outlet_id_idx" ON "devices"("tenant_id", "outlet_id");

-- CreateIndex
CREATE INDEX "devices_sync_status_idx" ON "devices"("sync_status");

-- CreateIndex
CREATE UNIQUE INDEX "outlets_slug_key" ON "outlets"("slug");

-- CreateIndex
CREATE INDEX "outlets_tenant_id_idx" ON "outlets"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "support_cases_slug_key" ON "support_cases"("slug");

-- CreateIndex
CREATE INDEX "support_cases_tenant_id_status_idx" ON "support_cases"("tenant_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "cafe_tables_slug_key" ON "cafe_tables"("slug");

-- CreateIndex
CREATE INDEX "cafe_tables_tenant_id_outlet_id_idx" ON "cafe_tables"("tenant_id", "outlet_id");

-- CreateIndex
CREATE UNIQUE INDEX "shifts_slug_key" ON "shifts"("slug");

-- CreateIndex
CREATE INDEX "shifts_tenant_id_outlet_id_user_id_idx" ON "shifts"("tenant_id", "outlet_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "cafe_orders_slug_key" ON "cafe_orders"("slug");

-- CreateIndex
CREATE INDEX "cafe_orders_tenant_id_outlet_id_status_idx" ON "cafe_orders"("tenant_id", "outlet_id", "status");

-- CreateIndex
CREATE INDEX "cafe_orders_tenant_id_created_at_idx" ON "cafe_orders"("tenant_id", "created_at");

-- CreateIndex
CREATE INDEX "rate_limit_buckets_expires_at_idx" ON "rate_limit_buckets"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_tokens_tenant_id_user_id_idx" ON "refresh_tokens"("tenant_id", "user_id");

-- CreateIndex
CREATE INDEX "refresh_tokens_family_id_idx" ON "refresh_tokens"("family_id");

-- CreateIndex
CREATE UNIQUE INDEX "roles_slug_key" ON "roles"("slug");

-- CreateIndex
CREATE INDEX "roles_tenant_id_idx" ON "roles"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "roles_tenant_id_key_key" ON "roles"("tenant_id", "key");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_payments_slug_key" ON "subscription_payments"("slug");

-- CreateIndex
CREATE INDEX "subscription_payments_tenant_id_created_at_idx" ON "subscription_payments"("tenant_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "tenants_slug_key" ON "tenants"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "users_slug_key" ON "users"("slug");

-- CreateIndex
CREATE INDEX "users_tenant_id_role_idx" ON "users"("tenant_id", "role");

-- CreateIndex
CREATE INDEX "users_tenant_id_email_idx" ON "users"("tenant_id", "email");

-- AddForeignKey
ALTER TABLE "audit_alerts" ADD CONSTRAINT "audit_alerts_rule_id_fkey" FOREIGN KEY ("rule_id") REFERENCES "audit_rules"("ruleId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_alerts" ADD CONSTRAINT "audit_alerts_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "audit_logs"("auditId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_alerts" ADD CONSTRAINT "audit_alerts_acknowledged_by_fkey" FOREIGN KEY ("acknowledged_by") REFERENCES "users"("userId") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("userId") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("userId") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "devices" ADD CONSTRAINT "devices_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "devices" ADD CONSTRAINT "devices_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlets" ADD CONSTRAINT "outlets_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_cases" ADD CONSTRAINT "support_cases_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_cases" ADD CONSTRAINT "support_cases_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("userId") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cafe_tables" ADD CONSTRAINT "cafe_tables_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cafe_tables" ADD CONSTRAINT "cafe_tables_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cafe_orders" ADD CONSTRAINT "cafe_orders_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cafe_orders" ADD CONSTRAINT "cafe_orders_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cafe_orders" ADD CONSTRAINT "cafe_orders_table_id_fkey" FOREIGN KEY ("table_id") REFERENCES "cafe_tables"("table_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cafe_orders" ADD CONSTRAINT "cafe_orders_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "devices"("deviceId") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roles" ADD CONSTRAINT "roles_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_payments" ADD CONSTRAINT "subscription_payments_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_payments" ADD CONSTRAINT "subscription_payments_recorded_by_id_fkey" FOREIGN KEY ("recorded_by_id") REFERENCES "users"("userId") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("roleId") ON DELETE SET NULL ON UPDATE CASCADE;

