import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../../app.js";
import { signAccessToken } from "../../lib/jwt.js";
import { groupRepository } from "../groups/groups.repository.js";
import { activityRepository } from "./activity.repository.js";

vi.mock("../groups/groups.repository.js", () => ({
  groupRepository: { isMember: vi.fn() },
}));
vi.mock("./activity.repository.js", () => ({
  activityRepository: { listByGroup: vi.fn() },
}));

const groups = vi.mocked(groupRepository);
const activity = vi.mocked(activityRepository);

const getActivity = () =>
  request(app)
    .get("/groups/5/activity")
    .set("Authorization", `Bearer ${signAccessToken(1)}`);

beforeEach(() => {
  vi.resetAllMocks();
});

describe("GET /groups/:id/activity", () => {
  it("returns the group's activity to a member", async () => {
    groups.isMember.mockResolvedValue(true);
    activity.listByGroup.mockResolvedValue([
      {
        id: 3,
        type: "settlement",
        action: "created",
        recordId: 9,
        actor: { id: 2, name: "Kabir" },
        before: null,
        after: { fromUser: 2, toUser: 1, amount: 100 },
        createdAt: new Date(),
      },
    ]);

    const res = await getActivity();

    expect(res.status).toBe(200);
    expect(res.body[0]).toMatchObject({
      type: "settlement",
      actor: { name: "Kabir" },
    });
  });

  it("returns 404 to non-members without reading the log", async () => {
    groups.isMember.mockResolvedValue(false);

    expect((await getActivity()).status).toBe(404);
    expect(activity.listByGroup).not.toHaveBeenCalled();
  });
});
