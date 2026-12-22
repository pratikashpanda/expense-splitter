import { isUniqueViolation } from "../../db.js";
import { ConflictError, NotFoundError } from "../../errors.js";
import { usersService } from "../users/users.service.js";
import { groupRepository } from "./groups.repository.js";
import type { AddMemberInput, CreateGroupInput } from "./groups.schemas.js";
import type {
  Group,
  GroupDetails,
  GroupMember,
  GroupSummary,
} from "./groups.types.js";

export const groupsService = {
  async assertMember(groupId: number, userId: number): Promise<void> {
    const member = await groupRepository.isMember(groupId, userId);
    if (!member) throw new NotFoundError("Group not found");
  },

  async create(userId: number, { name }: CreateGroupInput): Promise<Group> {
    const id = await groupRepository.createWithOwner(name, userId);
    const group = await groupRepository.findById(id!);
    if (!group) throw new Error("Group missing right after creation");
    return group;
  },

  listForUser(userId: number): Promise<GroupSummary[]> {
    return groupRepository.findByUser(userId);
  },

  async getDetails(groupId: number, userId: number): Promise<GroupDetails> {
    await this.assertMember(groupId, userId);
    const [group, members] = await Promise.all([
      groupRepository.findById(groupId),
      groupRepository.findMembers(groupId),
    ]);
    if (!group) throw new NotFoundError("Group not found");
    return { ...group, members };
  },

  async addMember(
    groupId: number,
    requesterId: number,
    { email }: AddMemberInput,
  ): Promise<GroupMember> {
    await this.assertMember(groupId, requesterId);
    const user = await usersService.findByEmail(email);
    if (!user) throw new NotFoundError("No user registered with that email");

    try {
      await groupRepository.addMember(groupId, user.id);
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError(
          "ALREADY_MEMBER",
          "User is already a member in this group",
        );
      }
      throw err;
    }
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      joinedAt: new Date(),
    };
  },
};
