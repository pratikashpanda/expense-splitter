import { UnprocessableError } from "../../errors.js";
import { groupsService } from "../groups/groups.service.js";
import { settlementsRepository } from "./settlements.repository.js";
import type { createSettlementInput } from "./settlements.schema.js";
import type { Settlement } from "./settlements.types.js";

function translateDbError(err: unknown): unknown {
  switch ((err as { errorNum?: number })?.errorNum) {
    case 20011:
      return new UnprocessableError(
        "PAYER_NOT_MEMBER",
        "Payer is not a member of the group",
      );
    case 20012:
      return new UnprocessableError(
        "PAYEE_NOT_MEMBER",
        "Payee is not a member of the group",
      );
    case 20013:
      return new UnprocessableError(
        "SETTLEMENT_EXCEEDS_DEBT",
        "Settlement amount exceeds the debt",
      );
    default:
      return err;
  }
}

export const settlementsService = {
  async create(
    groupId: number,
    requesterId: number,
    input: createSettlementInput,
    idempotencyKey: string,
  ): Promise<{ settlement: Settlement; created: boolean }> {
    await groupsService.assertMember(groupId, requesterId);

    try {
      const { id, created } = await settlementsRepository.create(
        { groupId, ...input, idempotencyKey },
        requesterId,
      );
      const settlement = await settlementsRepository.findById(groupId, id);
      if (!settlement) {
        throw new Error("Settlement missing right after creation");
      }
      return { settlement, created };
    } catch (err) {
      throw translateDbError(err);
    }
  },

  async list(groupId: number, requesterId: number): Promise<Settlement[]> {
    await groupsService.assertMember(groupId, requesterId);
    return settlementsRepository.listByGroup(groupId);
  },
};
