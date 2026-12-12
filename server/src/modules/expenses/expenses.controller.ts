import type { Request, Response } from "express";
import { expenseService } from "./expenses.service.js";

export const expensesController = {
  create: async (req: Request, res: Response) => {
    const { expense, created } = await expenseService.create(
      Number(req.params.id),
      req.user!.id,
      req.body,
      req.idempotencyKey!,
    );
    res.status(created ? 201 : 200).json(expense);
  },

  list: async (req: Request, res: Response) => {
    res.json(await expenseService.list(Number(req.params.id), req.user!.id));
  },

  get: async (req: Request, res: Response) => {
    res.json(
      await expenseService.get(
        Number(req.params.id),
        req.user!.id,
        Number(req.params.expenseId),
      ),
    );
  },
};
