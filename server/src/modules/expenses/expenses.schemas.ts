import { z } from "zod";

const userId = z.number().int().positive();
const money = z.number().int().positive().max(100_000_000_000); // paise

const base = {
  description: z.string().trim().min(1).max(200),
  amount: money,
  paidBy: userId,
};

export const createExpenseSchema = z.discriminatedUnion("splitType", [
  z.object({
    ...base,
    splitType: z.literal("EQUAL"),
    participants: z.array(userId).min(1).max(100),
  }),
  z.object({
    ...base,
    splitType: z.literal("EXACT"),
    shares: z
      .array(z.object({ userId, amount: money }))
      .min(1)
      .max(100),
  }),
  z.object({
    ...base,
    splitType: z.literal("PERCENT"),
    shares: z
      .array(z.object({ userId, percent: z.number().positive().max(100) }))
      .min(1)
      .max(100),
  }),
  z.object({
    ...base,
    splitType: z.literal("SHARES"),
    shares: z
      .array(
        z.object({ userId, shares: z.number().int().positive().max(1000) }),
      )
      .min(1)
      .max(100),
  }),
]);

export const expenseParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  expenseId: z.coerce.number().int().positive(),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
