import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { groupIdParamsSchema } from "../groups/groups.schemas.js";
import { balancesController } from "./balances.controller.js";

export const balancesRouter = Router({ mergeParams: true });

balancesRouter.get(
  "/",
  validate({ params: groupIdParamsSchema }),
  balancesController.list,
);

balancesRouter.get(
  "/suggestions",
  validate({ params: groupIdParamsSchema }),
  balancesController.suggestions,
);
