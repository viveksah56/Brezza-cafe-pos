import { useRef, useState } from "react";
import { ImagePlus, Lock, ReceiptText, Save, Trash2, Upload } from "lucide-react";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { PageHeader } from "@/components/shared/saas/page-header";
import { SectionCard } from "@/components/shared/saas/section-card";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context";
import { notify } from "@/lib/notifications/notification";
import {
  PLATFORM_COPYRIGHT_FALLBACK,
  type TenantProfile,
  useTenantProfile,
  useUpdateTenantBranding,
  useUploadTenantMedia,
} from "../api/tenant-branding.api";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export default function CafeBrandingSettingsPage() {
  const { user } = useAuth();
  const navGroups = getWorkspaceNavGroups(user?.role);
  const { data: tenant, isLoading, isError, refetch } = useTenantProfile();

  return (
    <AppSidebarLayout navGroups={navGroups} headerTitle="Café Branding & Logo">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Tenant Branding"
          title="Café Logo & Business Details"
          description="Customize your café logo (hosted via Cloudinary), business profile, PAN/VAT number, and receipt headers while keeping Brezza platform copyright intact."
          actions={
            <StatusBadge
              status={tenant?.cloudinaryConfigured ? "active" : "pending"}
              label={
                tenant?.cloudinaryConfigured
                  ? "Cloudinary Connected"
                  : "Cloudinary Env Pending"
              }
            />
          }
        />

        {isLoading ? (
          <SectionCard title="Loading café profile...">
            <p className="text-sm text-muted-foreground">
              Fetching your tenant branding configuration.
            </p>
          </SectionCard>
        ) : isError || !tenant ? (
          <SectionCard title="Unable to load branding">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-muted-foreground">
                Could not retrieve your café branding profile from the server.
              </p>
              <Button type="button" onClick={() => void refetch()}>
                Retry
              </Button>
            </div>
          </SectionCard>
        ) : (
          <CafeBrandingForm key={tenant.slug} tenant={tenant} />
        )}
      </div>
    </AppSidebarLayout>
  );
}

function CafeBrandingForm({ tenant }: { tenant: TenantProfile }) {
  const updateMutation = useUpdateTenantBranding();
  const uploadMutation = useUploadTenantMedia();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(tenant.name ?? "");
  const [panVatNo, setPanVatNo] = useState(tenant.panVatNo ?? "");
  const [logoUrl, setLogoUrl] = useState(tenant.branding?.logoUrl ?? "");
  const [logoPublicId, setLogoPublicId] = useState<string | null>(
    tenant.branding?.logoPublicId ?? null,
  );
  const [tagline, setTagline] = useState(tenant.branding?.tagline ?? "");
  const [address, setAddress] = useState(tenant.branding?.address ?? "");
  const [phone, setPhone] = useState(tenant.branding?.phone ?? "");
  const [email, setEmail] = useState(tenant.branding?.email ?? "");
  const [website, setWebsite] = useState(tenant.branding?.website ?? "");
  const [receiptHeader, setReceiptHeader] = useState(
    tenant.branding?.receiptHeader ?? "",
  );
  const [receiptFooter, setReceiptFooter] = useState(
    tenant.branding?.receiptFooter ?? "",
  );

  const copyrightText = tenant.platformCopyright ?? PLATFORM_COPYRIGHT_FALLBACK;

  async function handleLogoFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_TYPES.has(file.type)) {
      notify.error("Only PNG, JPEG, and WebP logos are supported.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      notify.error("Logo file must be 5 MB or smaller.");
      return;
    }

    const dataUri = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ""));
      reader.onerror = () => reject(new Error("Failed to read image file"));
      reader.readAsDataURL(file);
    });

    try {
      const uploaded = await uploadMutation.mutateAsync({
        imageDataUri: dataUri,
        category: "logo",
      });
      setLogoUrl(uploaded.secureUrl);
      setLogoPublicId(uploaded.publicId);
      notify.success("Café logo uploaded to Cloudinary. Save changes to publish.");
    } catch (err) {
      notify.error(
        err instanceof Error
          ? err.message
          : "Cloudinary upload failed. Check CLOUDINARY_* credentials in root .env.",
      );
    }
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      notify.error("Café business name is required.");
      return;
    }
    try {
      await updateMutation.mutateAsync({
        name: name.trim(),
        panVatNo: panVatNo.trim() || null,
        branding: {
          logoUrl: logoUrl.trim() || null,
          logoPublicId,
          tagline: tagline.trim() || null,
          address: address.trim() || null,
          phone: phone.trim() || null,
          email: email.trim() || null,
          website: website.trim() || null,
          receiptHeader: receiptHeader.trim() || null,
          receiptFooter: receiptFooter.trim() || null,
        },
      });
      notify.success("Café branding & business details saved.");
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not save branding settings.");
    }
  }

  return (
    <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <SectionCard
                title="Café Logo (Cloudinary)"
                description="Upload a crisp PNG, JPEG, or WebP logo (max 5 MB). Stored securely in your tenant-scoped Cloudinary folder."
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-muted/40">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt={name || "Café logo"}
                        className="h-full w-full object-contain p-2"
                      />
                    ) : (
                      <ImagePlus className="size-8 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 space-y-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={handleLogoFileChange}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={uploadMutation.isPending}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Upload className="size-4" />
                        {uploadMutation.isPending
                          ? "Uploading to Cloudinary..."
                          : "Upload Logo"}
                      </Button>
                      {logoUrl ? (
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => {
                            setLogoUrl("");
                            setLogoPublicId(null);
                          }}
                        >
                          <Trash2 className="size-4" />
                          Remove
                        </Button>
                      ) : null}
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="branding-logo-url">Logo URL (Cloudinary HTTPS)</Label>
                      <Input
                        id="branding-logo-url"
                        type="url"
                        value={logoUrl}
                        onChange={(e) => setLogoUrl(e.target.value)}
                        placeholder="https://res.cloudinary.com/..."
                      />
                    </div>
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                title="Business Identity & Contact"
                description="Printed on customer receipts, invoices, and your outlet headers."
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="branding-name">Café / Business Name</Label>
                    <Input
                      id="branding-name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Himalayan Brew House"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="branding-pan">PAN / VAT Number</Label>
                    <Input
                      id="branding-pan"
                      value={panVatNo}
                      onChange={(e) => setPanVatNo(e.target.value)}
                      placeholder="e.g. 601234567"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="branding-phone">Contact Phone</Label>
                    <Input
                      id="branding-phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+977-98XXXXXXXX"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="branding-tagline">Tagline</Label>
                    <Input
                      id="branding-tagline"
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      placeholder="Specialty Nepali Coffee & Fresh Bakes"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="branding-address">Primary Address</Label>
                    <Input
                      id="branding-address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Jhamsikhel, Lalitpur, Nepal"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="branding-email">Business Email</Label>
                    <Input
                      id="branding-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="hello@yourcafe.com.np"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="branding-website">Website</Label>
                    <Input
                      id="branding-website"
                      type="url"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="https://yourcafe.com.np"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="branding-receipt-header">Receipt Header Note</Label>
                    <Input
                      id="branding-receipt-header"
                      value={receiptHeader}
                      onChange={(e) => setReceiptHeader(e.target.value)}
                      placeholder="Welcome! Free Wi-Fi: BrewGuest"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="branding-receipt-footer">Receipt Footer Thank-You</Label>
                    <Input
                      id="branding-receipt-footer"
                      value={receiptFooter}
                      onChange={(e) => setReceiptFooter(e.target.value)}
                      placeholder="Thank you for visiting! See you again."
                    />
                  </div>
                </div>
                <div className="mt-6 flex justify-end">
                  <Button type="submit" disabled={updateMutation.isPending}>
                    <Save className="size-4" />
                    {updateMutation.isPending ? "Saving..." : "Save Branding & Details"}
                  </Button>
                </div>
              </SectionCard>
            </div>

            <div className="space-y-6 lg:col-span-5">
              <SectionCard
                title="Live Receipt & Header Preview"
                description="How your branding appears alongside the protected platform copyright."
              >
                <div className="rounded-2xl border border-border bg-background p-5 text-center shadow-xs">
                  <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-border bg-card">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt={name || "Café logo preview"}
                        className="h-full w-full object-contain p-1.5"
                      />
                    ) : (
                      <ReceiptText className="size-7 text-primary-ink" />
                    )}
                  </div>
                  <p className="text-base font-bold text-foreground">
                    {name.trim() || "Your Café Name"}
                  </p>
                  {tagline.trim() ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">{tagline}</p>
                  ) : null}
                  {address.trim() ? (
                    <p className="mt-1 text-xs text-muted-foreground">{address}</p>
                  ) : null}
                  {phone.trim() || panVatNo.trim() ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {[phone.trim(), panVatNo.trim() ? `PAN/VAT: ${panVatNo.trim()}` : ""]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  ) : null}
                  {receiptHeader.trim() ? (
                    <p className="mt-3 border-t border-dashed border-border pt-3 text-xs text-foreground">
                      {receiptHeader}
                    </p>
                  ) : null}
                  <div className="my-4 border-y border-dashed border-border py-3 text-left text-xs tabular-nums">
                    <div className="flex justify-between">
                      <span>2x Masala Chiya</span>
                      <span>NPR 180.00</span>
                    </div>
                    <div className="mt-1 flex justify-between font-semibold text-foreground">
                      <span>Total (incl. 13% VAT)</span>
                      <span>NPR 203.40</span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {receiptFooter.trim() || "Thank you for visiting!"}
                  </p>
                  <div className="mt-4 flex items-center justify-center gap-1.5 rounded-lg bg-muted/60 px-3 py-2 text-[11px] font-medium text-muted-foreground">
                    <Lock className="size-3.5 shrink-0" />
                    <span>{copyrightText}</span>
                  </div>
                </div>
              </SectionCard>
            </div>
          </form>
  );
}
