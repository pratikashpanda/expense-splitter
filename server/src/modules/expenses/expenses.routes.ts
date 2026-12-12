import { Router } from "express";
import { requireIdempotencyKey } from "../../middleware/idempotency.js";
import { validate } from "../../middleware/validate.js";
import { groupIdParamsSchema } from "../groups/groups.schemas.js";
import { expensesController } from "./expenses.controller.js";
import {
  createExpenseSchema,
  expenseParamsSchema,
} from "./expenses.schemas.js";

export const expensesRouter = Router({ mergeParams: true });

expensesRouter.post(
  "/",
  requireIdempotencyKey,
  validate({ params: groupIdParamsSchema, body: createExpenseSchema }),
  expensesController.create,
);
expensesRouter.get(
  "/",
  validate({ params: groupIdParamsSchema }),
  expensesController.list,
);
expensesRouter.get(
  "/:expenseId",
  validate({ params: expenseParamsSchema }),
  expensesController.get,
);
