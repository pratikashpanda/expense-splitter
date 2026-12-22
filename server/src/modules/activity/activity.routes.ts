import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { groupIdParamsSchema } from "../groups/groups.schemas.js";
import { activityController } from "./activity.controller.js";

export const activityRouter = Router({ mergeParams: true });

activityRouter.get(
  "/",
  validate({ params: groupIdParamsSchema }),
  activityController.list,
);
