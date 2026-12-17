import { Router } from "express";
import { requireIdempotencyKey } from "../../middleware/idempotency.js";
import { validate } from "../../middleware/validate.js";
import { groupIdParamsSchema } from "../groups/groups.schemas.js";
import { settlementsController } from "./settlements.controller.js";
import { createSettlementSchema } from "./settlements.schema.js";

export const settlementsRouter = Router({ mergeParams: true });

settlementsRouter.post(
  "/",
  requireIdempotencyKey,
  validate({ params: groupIdParamsSchema, body: createSettlementSchema }),
  settlementsController.create,
);
settlementsRouter.get(
  "/",
  validate({ params: groupIdParamsSchema }),
  settlementsController.list,
);
