-- Phase 1: SEC-001 & DB-001
-- Enables and FORCES Row-Level Security on all tenant-owned tables, adds
-- composite foreign keys to prevent cross-tenant relation inserts, adds
-- narrow SECURITY DEFINER pre-auth lookup functions, and grants minimal
-- privileges to chiyapos_runtime.

-- 1. Composite unique keys for cross-tenant relation integrity
ALTER TABLE "public"."outlets" ADD CONSTRAINT "outlets_tenant_id_outlet_id_key" UNIQUE ("tenant_id", "outletId");
ALTER TABLE "public"."users" ADD CONSTRAINT "users_tenant_id_user_id_key" UNIQUE ("tenant_id", "userId");
ALTER TABLE "public"."devices" ADD CONSTRAINT "devices_tenant_id_device_id_key" UNIQUE ("tenant_id", "deviceId");
ALTER TABLE "public"."cafe_tables" ADD CONSTRAINT "cafe_tables_tenant_id_table_id_key" UNIQUE ("tenant_id", "table_id");
ALTER TABLE "public"."shifts" ADD CONSTRAINT "shifts_tenant_id_shift_id_key" UNIQUE ("tenant_id", "shift_id");
ALTER TABLE "public"."cafe_orders" ADD CONSTRAINT "cafe_orders_tenant_id_order_id_key" UNIQUE ("tenant_id", "order_id");

-- 2. Composite foreign keys ensuring child rows cannot reference another tenant's outlet/table/user
ALTER TABLE "public"."users"
  ADD CONSTRAINT "users_tenant_outlet_fk"
  FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "public"."devices"
  ADD CONSTRAINT "devices_tenant_outlet_fk"
  FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "public"."cafe_tables"
  ADD CONSTRAINT "cafe_tables_tenant_outlet_fk"
  FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public"."shifts"
  ADD CONSTRAINT "shifts_tenant_outlet_fk"
  FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public"."shifts"
  ADD CONSTRAINT "shifts_tenant_user_fk"
  FOREIGN KEY ("tenant_id", "user_id") REFERENCES "public"."users"("tenant_id", "userId")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public"."cafe_orders"
  ADD CONSTRAINT "cafe_orders_tenant_outlet_fk"
  FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public"."cafe_orders"
  ADD CONSTRAINT "cafe_orders_tenant_table_fk"
  FOREIGN KEY ("tenant_id", "table_id") REFERENCES "public"."cafe_tables"("tenant_id", "table_id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "public"."cafe_orders"
  ADD CONSTRAINT "cafe_orders_tenant_user_fk"
  FOREIGN KEY ("tenant_id", "created_by_id") REFERENCES "public"."users"("tenant_id", "userId")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "public"."refresh_tokens"
  ADD CONSTRAINT "refresh_tokens_tenant_user_fk"
  FOREIGN KEY ("tenant_id", "user_id") REFERENCES "public"."users"("tenant_id", "userId")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- 3. Enable and FORCE Row-Level Security on every tenant-owned table
DO $$
DECLARE
  t text;
  tenant_tables text[] := ARRAY[
    'users',
    'outlets',
    'devices',
    'roles',
    'refresh_tokens',
    'cafe_tables',
    'shifts',
    'cafe_orders',
    'audit_logs',
    'audit_rules',
    'audit_alerts',
    'audit_seals',
    'subscription_payments'
  ];
BEGIN
  FOREACH t IN ARRAY tenant_tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY;', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', t || '_tenant_isolation', t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL USING (tenant_id = NULLIF(current_setting(''app.tenant_id'', true), '''')::uuid) WITH CHECK (tenant_id = NULLIF(current_setting(''app.tenant_id'', true), '''')::uuid);',
      t || '_tenant_isolation',
      t
    );
  END LOOP;
END
$$;

-- 4. Narrow SECURITY DEFINER pre-auth lookup functions (locked search_path)
-- Used strictly before app.tenant_id is established (login, PIN login, refresh).
CREATE OR REPLACE FUNCTION public.fn_auth_lookup_user_by_email(p_email text)
RETURNS TABLE (
  user_id uuid,
  slug text,
  tenant_id uuid,
  tenant_slug text,
  tenant_name text,
  plan_id text,
  tenant_status text,
  name text,
  email text,
  role text,
  password_hash text,
  is_active boolean,
  status text,
  outlet_id uuid
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    u."userId" AS user_id,
    u.slug,
    u.tenant_id,
    t.slug AS tenant_slug,
    t.name AS tenant_name,
    t.plan_id,
    t.status::text AS tenant_status,
    u.name,
    u.email,
    u.role::text AS role,
    u.password_hash,
    u.is_active,
    u.status::text AS status,
    u.outlet_id
  FROM public.users u
  JOIN public.tenants t ON t."tenantId" = u.tenant_id
  WHERE lower(u.email) = lower(p_email)
    AND u.deleted_at IS NULL
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.fn_auth_lookup_device(p_device_slug text)
RETURNS TABLE (
  device_id uuid,
  slug text,
  tenant_id uuid,
  tenant_slug text,
  tenant_name text,
  plan_id text,
  tenant_status text,
  outlet_id uuid,
  outlet_slug text,
  outlet_name text,
  device_key_hash text,
  revoked_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    d."deviceId" AS device_id,
    d.slug,
    d.tenant_id,
    t.slug AS tenant_slug,
    t.name AS tenant_name,
    t.plan_id,
    t.status::text AS tenant_status,
    d.outlet_id,
    o.slug AS outlet_slug,
    o.name AS outlet_name,
    d.device_key_hash,
    d.revoked_at
  FROM public.devices d
  JOIN public.tenants t ON t."tenantId" = d.tenant_id
  JOIN public.outlets o ON o."outletId" = d.outlet_id AND o.tenant_id = d.tenant_id
  WHERE d.slug = p_device_slug
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.fn_auth_lookup_refresh_token(p_token_id uuid)
RETURNS TABLE (
  token_id uuid,
  family_id uuid,
  tenant_id uuid,
  user_id uuid,
  device_id uuid,
  token_hash text,
  expires_at timestamptz,
  revoked_at timestamptz,
  reused_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    rt."tokenId" AS token_id,
    rt.family_id,
    rt.tenant_id,
    rt.user_id,
    rt.device_id,
    rt.token_hash,
    rt.expires_at,
    rt.revoked_at,
    rt.reused_at
  FROM public.refresh_tokens rt
  WHERE rt."tokenId" = p_token_id
  LIMIT 1;
$$;

-- 5. Minimal grants for restricted runtime role (chiyapos_runtime)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'chiyapos_runtime') THEN
    REVOKE ALL ON SCHEMA public FROM PUBLIC;
    GRANT USAGE ON SCHEMA public TO chiyapos_runtime;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO chiyapos_runtime;
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO chiyapos_runtime;
    GRANT EXECUTE ON FUNCTION public.fn_auth_lookup_user_by_email(text) TO chiyapos_runtime;
    GRANT EXECUTE ON FUNCTION public.fn_auth_lookup_device(text) TO chiyapos_runtime;
    GRANT EXECUTE ON FUNCTION public.fn_auth_lookup_refresh_token(uuid) TO chiyapos_runtime;
  END IF;
END
$$;
