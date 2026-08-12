import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

function createImportUrl(relativePath) {
  return new URL(relativePath, import.meta.url).href;
}

test('license cards can be generated, redeemed, and enforced for free quota', async () => {
  const previousCwd = process.cwd();
  const tempDir = mkdtempSync(path.join(tmpdir(), 'license-store-'));

  try {
    process.chdir(tempDir);
    globalThis.__learningSystemDb__ = undefined;

    const [{ createUser, getUserById }, adminStore, entitlementStore, accessStore, planStore] =
      await Promise.all([
        import(createImportUrl('../src/lib/authStore.ts')),
        import(createImportUrl('../src/lib/licenseAdminStore.ts')),
        import(createImportUrl('../src/lib/licenseEntitlementStore.ts')),
        import(createImportUrl('../src/lib/licenseAccessStore.ts')),
        import(createImportUrl('../src/lib/licensePlanAdminStore.ts')),
      ]);

    const paidUser = await createUser({
      displayName: '付费学生',
      password: 'password123',
      role: 'learner',
      username: 'paid_student',
    });
    const freeUser = await createUser({
      displayName: '免费学生',
      password: 'password123',
      role: 'learner',
      username: 'free_student',
    });
    const plans = await adminStore.listLicensePlans();
    const monthlyPlan = plans.find((plan) => plan.id === 'monthly-30-days');
    assert.ok(monthlyPlan);

    const cards = await adminStore.generateLicenseCards({
      count: 1,
      maxRedemptions: 1,
      note: '自动化测试',
      planId: monthlyPlan.id,
    });
    assert.equal(cards.length, 1);
    assert.match(cards[0].code, /^LS-\d{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);

    const redeemed = await entitlementStore.redeemLicenseCode(paidUser.id, cards[0].code);
    assert.equal(redeemed.entitlement.planId, monthlyPlan.id);
    assert.equal(redeemed.entitlement.features.studio, true);
    assert.equal((await getUserById(paidUser.id))?.canAccessStudio, true);
    await assert.rejects(
      () => entitlementStore.redeemLicenseCode(paidUser.id, cards[0].code),
      /授权码无效或不可用/,
    );

    for (let index = 0; index < 5; index += 1) {
      const access = await accessStore.consumeFeatureAccess({
        feature: 'chat',
        now: 1_800_000_000_000,
        user: freeUser,
      });
      assert.equal(access.tier, 'free');
    }

    await assert.rejects(
      () =>
        accessStore.consumeFeatureAccess({
          feature: 'chat',
          now: 1_800_000_000_000,
          user: freeUser,
        }),
      (error) =>
        error instanceof accessStore.LicenseAccessError &&
      error.code === 'PAYMENT_REQUIRED',
    );

    const customPlan = await adminStore.createLicensePlan({
      dailyChatLimit: 8,
      durationDays: 5,
      features: { chat: true },
      name: '可删除测试套餐',
    });
    await planStore.setLicensePlanActive(customPlan.id, false);
    assert.equal(
      (await adminStore.listLicensePlans()).find((plan) => plan.id === customPlan.id)
        ?.isActive,
      false,
    );
    await planStore.deleteUnusedLicensePlan(customPlan.id);
    assert.equal(
      (await adminStore.listLicensePlans()).some((plan) => plan.id === customPlan.id),
      false,
    );

    const usedPlan = await adminStore.createLicensePlan({
      dailyChatLimit: 8,
      durationDays: 5,
      features: { chat: true },
      name: '已使用测试套餐',
    });
    await adminStore.generateLicenseCards({
      count: 1,
      planId: usedPlan.id,
    });
    await assert.rejects(
      () => planStore.deleteUnusedLicensePlan(usedPlan.id),
      /已有授权卡或用户权益/,
    );
    await assert.rejects(
      () => planStore.deleteUnusedLicensePlan(monthlyPlan.id),
      /内置套餐不能删除/,
    );
  } finally {
    if (typeof globalThis.__learningSystemDb__?.close === 'function') {
      globalThis.__learningSystemDb__.close();
    }
    globalThis.__learningSystemDb__ = undefined;
    process.chdir(previousCwd);
    rmSync(tempDir, { force: true, recursive: true });
  }
});
