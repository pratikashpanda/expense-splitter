import { z } from "zod";

const userId = z.number().int().positive();

export const createSettlementSchema = z
  .object({
    fromUser: userId,
    toUser: userId,
    amount: z.number().int().positive(),
  })
  .refine((s) => s.fromUser !== s.toUser, {
    path: ["toUser"],
    message: "From user and to user must be different",
  });

export type createSettlementInput = z.infer<typeof createSettlementSchema>;
