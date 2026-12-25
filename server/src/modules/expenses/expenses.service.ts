import { NotFoundError, UnprocessableError } from "../../errors.js";
import { groupsService } from "../groups/groups.service.js";
import { expenseRepository } from "./expense.repository.js";
import type {
  ExpenseData,
  ExpenseDetails,
  ExpenseSummary,
} from "./expense.types.js";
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
    case 20004:
      return new NotFoundError("Expense not found");
    default:
      return err;
  }
}

const toExpenseData = (
  groupId: number,
  input: CreateExpenseInput,
): ExpenseData => ({
  groupId,
  paidBy: input.paidBy,
  description: input.description,
  amount: input.amount,
  splitType: input.splitType,
  shares: computeShares(input),
});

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

    const data = toExpenseData(groupId, input);

    try {
      const { id, created } = await expenseRepository.create(
        { ...data, idempotencyKey },
        requestedId,
      );
      return { expense: await load(groupId, id), created };
    } catch (err) {
      throw translateDbError(err);
    }
  },

  async update(
    groupId: number,
    requesterId: number,
    expenseId: number,
    input: CreateExpenseInput,
  ): Promise<ExpenseDetails> {
    await groupsService.assertMember(groupId, requesterId);

    const data = toExpenseData(groupId, input);

    try {
      await expenseRepository.update(expenseId, data, requesterId);
    } catch (err) {
      throw translateDbError(err);
    }
    return load(groupId, expenseId);
  },

  async remove(
    groupId: number,
    requesterId: number,
    expenseId: number,
  ): Promise<void> {
    await groupsService.assertMember(groupId, requesterId);
    const removed = await expenseRepository.remove(
      groupId,
      expenseId,
      requesterId,
    );
    if (!removed) throw new NotFoundError("Expense not found");
  },

  async list(
    groupId: number,
    requesterId: number,
  ): Promise<ExpenseSummary[]> {
    await groupsService.assertMember(groupId, requesterId);
    return expenseRepository.listByGroup(groupId, requesterId);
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
