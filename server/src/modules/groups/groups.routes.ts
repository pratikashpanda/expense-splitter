import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth.js";
import { groupsController } from "./groups.controller.js";
import {
  addMemberSchema,
  createGroupSchema,
  groupIdParamsSchema,
} from "./groups.schemas.js";
import { validate } from "../../middleware/validate.js";
import { expensesRouter } from "../expenses/expenses.routes.js";
import { balancesRouter } from "../balances/balances.routes.js";
import { activityRouter } from "../activity/activity.routes.js";
import { settlementsRouter } from "../settlements/settlements.routes.js";

export const groupsRouter = Router();

groupsRouter.use(requireAuth);

groupsRouter.post(
  "/",
  validate({ body: createGroupSchema }),
  groupsController.create,
);
groupsRouter.get("/", groupsController.list);
groupsRouter.get(
  "/:id",
  validate({ params: groupIdParamsSchema }),
  groupsController.get,
);
groupsRouter.post(
  "/:id/members",
  validate({ params: groupIdParamsSchema, body: addMemberSchema }),
  groupsController.addMember,
);
groupsRouter.use("/:id/expenses", expensesRouter);
groupsRouter.use("/:id/balances", balancesRouter);
groupsRouter.use("/:id/settlements", settlementsRouter);
groupsRouter.use("/:id/activity", activityRouter);
