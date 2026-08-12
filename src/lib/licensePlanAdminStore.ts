import { getDatabase } from './database';

const BUILT_IN_PLAN_IDS = new Set([
  'trial-7-days',
  'monthly-30-days',
  'yearly-365-days',
]);

function getPlanName(planId: string) {
  const row = getDatabase()
    .prepare('SELECT name FROM license_plans WHERE id = :planId')
    .get<{ name: string }>({ planId });

  if (!row) {
    throw new Error('套餐不存在。');
  }

  return row.name;
}

function countPlanUsage(planId: string) {
  const row = getDatabase()
    .prepare(`
      SELECT
        (SELECT COUNT(*) FROM license_cards WHERE plan_id = :planId) AS cardCount,
        (SELECT COUNT(*) FROM user_entitlements WHERE plan_id = :planId) AS entitlementCount
    `)
    .get<{ cardCount: number; entitlementCount: number }>({ planId });

  return {
    cardCount: Number(row?.cardCount ?? 0),
    entitlementCount: Number(row?.entitlementCount ?? 0),
  };
}

export async function setLicensePlanActive(planId: string, isActive: boolean) {
  const planName = getPlanName(planId);
  getDatabase()
    .prepare(`
      UPDATE license_plans
      SET is_active = :isActive, updated_at = :updatedAt
      WHERE id = :planId
    `)
    .run({
      isActive: isActive ? 1 : 0,
      planId,
      updatedAt: Date.now(),
    });

  return { planName };
}

export async function deleteUnusedLicensePlan(planId: string) {
  const planName = getPlanName(planId);
  if (BUILT_IN_PLAN_IDS.has(planId)) {
    throw new Error('内置套餐不能删除，可以停用。');
  }

  const usage = countPlanUsage(planId);
  if (usage.cardCount > 0 || usage.entitlementCount > 0) {
    throw new Error('该套餐已有授权卡或用户权益，不能删除，可以停用。');
  }

  getDatabase()
    .prepare('DELETE FROM license_plans WHERE id = :planId')
    .run({ planId });

  return { planName };
}
