import type { Request, Response } from "express";
import { settlementsService } from "./settlements.service.js";

export const settlementsController = {
  create: async (req: Request, res: Response) => {
    const { settlement, created } = await settlementsService.create(
      Number(req.params.id),
      req.user!.id,
      req.body,
      req.idempotencyKey!,
    );
    res.status(created ? 201 : 200).json(settlement);
  },

  list: async (req: Request, res: Response) => {
    res.json(
      await settlementsService.list(Number(req.params.id), req.user!.id),
    );
  },
};