import type { Request, Response } from "express";
import { groupsService } from "./groups.service.js";

export const groupsController = {
  create: async (req: Request, res: Response) => {
    res.status(201).json(await groupsService.create(req.user!.id, req.body));
  },

  list: async (req: Request, res: Response) => {
    res.json(await groupsService.listForUser(req.user!.id));
  },

  get: async (req: Request, res: Response) => {
    const groupId = Number(req.params.id);
    res.json(await groupsService.getDetails(groupId, req.user!.id));
  },

  addMember: async (req: Request, res: Response) => {
    const groupId = Number(req.params.id);
    const member = await groupsService.addMember(
      groupId,
      req.user!.id,
      req.body,
    );
    res.status(201).json(member);
  },
};
