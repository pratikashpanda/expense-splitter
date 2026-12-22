import { groupsService } from "../groups/groups.service.js";
import { activityRepository } from "./activity.repository.js";
import type { Activity } from "./activity.types.js";

export const activityService = {
  async list(groupId: number, requesterId: number): Promise<Activity[]> {
    await groupsService.assertMember(groupId, requesterId);
    return activityRepository.listByGroup(groupId);
  },
};
