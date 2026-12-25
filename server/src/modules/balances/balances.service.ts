import { groupsService } from "../groups/groups.service.js";
import type { MemberBalanceDetails, Transfer } from "./balances.types.js";
import { balanceRepository } from "./balances.repository.js";
import { toBalance } from "./balances.js";
import { simplifyDebts } from "./simplify.js";

export const balancesServices = {
  async list(
    groupId: number,
    requesterId: number,
  ): Promise<MemberBalanceDetails[]> {
    await groupsService.assertMember(groupId, requesterId);
    const totals = await balanceRepository.findTotals(groupId);
    return totals.map(toBalance);
  },

  async suggestions(groupId: number, requesterId: number): Promise<Transfer[]> {
    const balances = await balancesServices.list(groupId, requesterId);
    return simplifyDebts(balances);
  },
};
