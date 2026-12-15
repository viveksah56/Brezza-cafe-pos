import { z } from "zod";

export const createExpenseCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(255).optional(),
});

export const createExpenseSchema = z.object({
  outletSlug: z.string().trim().min(1).optional(),
  categoryId: z.string().uuid(),
  description: z.string().trim().min(2).max(255),
  amountPaisa: z.union([
    z.string().regex(/^\d+$/, "Amount must be positive integer paisa"),
    z.number().int().positive(),
  ]),
  expenseDate: z.string().datetime().optional(),
  paymentMethod: z.enum(["cash", "bank_transfer", "esewa", "khalti", "fonepay", "card"]).default("cash"),
  payee: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(500).optional(),
  submitAsApproved: z.boolean().optional().default(false),
});

export const reverseExpenseSchema = z.object({
  reason: z.string().trim().min(3, "Reversal reason is required").max(255),
});

export type CreateExpenseCategoryInput = z.infer<typeof createExpenseCategorySchema>;
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type ReverseExpenseInput = z.infer<typeof reverseExpenseSchema>;
