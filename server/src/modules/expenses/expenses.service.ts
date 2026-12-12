import { NotFoundError, UnprocessableError } from "../../errors.js";
import { groupsService } from "../groups/groups.service.js";
import { expenseRepository } from "./expense.repository.js";
import type { Expense, ExpenseDetails } from "./expense.types.js";
import type { CreateExpenseInput } from "./expenses.schemas.js";
import { computeShares } from "./splits.js";

function translateDbError(err: unknown): unknown {
  switch ((err as { errorNum?: number })?.errorNum) {
    case 20001:
      return new UnprocessableError(
        "PAYER_NOT_MEMBER",
        "Payer is not a member of this group",
      );
    case 20002:
      return new UnprocessableError(
        "PARTICIPANT_NOT_MEMBER",
        "A participant is not a member of this group",
      );
    case 20003:
      return new UnprocessableError(
        "SPLIT_MISMATCH",
        "Shares do not add up to the expense amount",
      );
    default:
      return err;
  }
}

async function load(
  groupId: number,
  expenseId: number,
): Promise<ExpenseDetails> {
  const expense = await expenseRepository.findById(groupId, expenseId);
  if (!expense) throw new NotFoundError("Expense not found");
  const shares = await expenseRepository.findShares(expenseId);
  return { ...expense, shares };
}

export const expenseService = {
  async create(
    groupId: number,
    requestedId: number,
    input: CreateExpenseInput,
    idempotencyKey: string,
  ): Promise<{ expense: ExpenseDetails; created: boolean }> {
    await groupsService.assertMember(groupId, requestedId);

    const shares = computeShares(input);

    try {
      const { id, created } = await expenseRepository.create({
        groupId,
        paidBy: input.paidBy,
        description: input.description,
        amount: input.amount,
        splitType: input.splitType,
        shares,
        idempotencyKey,
      });
      return { expense: await load(groupId, id), created };
    } catch (err) {
      throw translateDbError(err);
    }
  },

  async list(groupId: number, requesterId: number): Promise<Expense[]> {
    await groupsService.assertMember(groupId, requesterId);
    return expenseRepository.listByGroup(groupId);
  },

  async get(
    groupId: number,
    requestedId: number,
    expenseId: number,
  ): Promise<ExpenseDetails> {
    await groupsService.assertMember(groupId, requestedId);
    return load(groupId, expenseId);
  },
};
