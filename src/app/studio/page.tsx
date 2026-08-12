import ChatContainer from '@/components/ChatContainer';
import { requireStudioUser } from '@/lib/authSession';
import {
  listUserChatSessionListItems,
  readUserChatSession,
} from '@/lib/serverChatSessionStore';

export default async function StudioPage() {
  const currentUser = await requireStudioUser('/studio');
  const initialSessionSummaries = await listUserChatSessionListItems(currentUser.id);
  const initialSession = initialSessionSummaries[0]
    ? await readUserChatSession(currentUser.id, initialSessionSummaries[0].id)
    : null;

  return (
    <main className="h-[100dvh] overflow-hidden">
      <ChatContainer
        currentUser={currentUser}
        initialSession={initialSession}
        initialSessionSummaries={initialSessionSummaries}
      />
    </main>
  );
}
