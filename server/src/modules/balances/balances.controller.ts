import type { Request, Response } from "express";
import { balancesServices } from "./balances.service.js";

export const balancesController = {
  list: async (req: Request, res: Response) => {
    res.json(await balancesServices.list(Number(req.params.id), req.user!.id));
  },

  suggestions: async (req: Request, res: Response) => {
    res.json(
      await balancesServices.suggestions(Number(req.params.id), req.user!.id),
    );
  },
};
