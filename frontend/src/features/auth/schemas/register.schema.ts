import { z } from "zod";

export const registerSchema = z
  .object({
    businessName: z
      .string()
      .trim()
      .min(2, "Café / business name must be at least 2 characters")
      .max(120, "Café / business name is too long"),
    ownerName: z
      .string()
      .trim()
      .min(2, "Your full name must be at least 2 characters")
      .max(120, "Name is too long"),
    email: z.string().trim().email("Enter a valid email address"),
    phone: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => !val || val.length >= 7,
        "Phone number must be at least 7 digits",
      ),
    outletName: z
      .string()
      .trim()
      .min(2, "Primary branch name must be at least 2 characters")
      .max(120, "Branch name is too long"),
    outletAddress: z.string().trim().max(255).optional(),
    panVatNo: z.string().trim().max(30).optional(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password is too long"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;
