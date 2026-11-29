import { z } from "zod";

export const createGroupSchema = z.object({
  name: z.string().trim().min(1).max(200),
});

export const addMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
});

export const groupIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateGroupInput = z.infer<typeof createGroupSchema>;
export type AddMemberInput = z.infer<typeof addMemberSchema>;
