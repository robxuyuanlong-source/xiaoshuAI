import ProfileSettings from '@/components/ProfileSettings';
import { requireCurrentUser } from '@/lib/authSession';
import { readLatestLearningPlan } from '@/lib/serverLearningPlanStore';
import { readServerLearningMemory, getUserMemoryOwnerKey } from '@/lib/serverLearningMemoryStore';

export default async function ProfilePage() {
  const currentUser = await requireCurrentUser('/profile');
  const memory = await readServerLearningMemory(
    getUserMemoryOwnerKey(currentUser.id),
  );
  const learningPlan = await readLatestLearningPlan(currentUser.id);

  return (
    <ProfileSettings
      currentUser={currentUser}
      learningPlan={learningPlan}
      memory={memory}
    />
  );
}
