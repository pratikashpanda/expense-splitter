import type { Request, Response } from "express";
import { activityService } from "./activity.service.js";

export const activityController = {
  list: async (req: Request, res: Response) => {
    res.json(await activityService.list(Number(req.params.id), req.user!.id));
  },
};
