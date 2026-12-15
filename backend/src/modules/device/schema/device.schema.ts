import { z } from "zod";

const slugSchema = z
  .string()
  .min(3)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug format");

export const registerDeviceSchema = z.object({
  outletSlug: slugSchema,
  name: z.string().min(2).max(100),
  platform: z.enum(["android", "ios", "web"]),
  appVersion: z.string().max(30).optional(),
});

export const deviceSlugParamsSchema = z.object({
  slug: slugSchema,
});

export const pushTokenSchema = z.object({
  pushToken: z.string().min(1).max(512),
});

export type RegisterDeviceInput = z.infer<typeof registerDeviceSchema>;
export type PushTokenInput = z.infer<typeof pushTokenSchema>;
