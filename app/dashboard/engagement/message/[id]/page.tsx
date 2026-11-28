import { notFound } from "next/navigation";
import { getConversationPage } from "@/actions/chat";
import ChatIdWindow from "@/sections/messages/ChatIdWindow";

export const dynamic = "force-dynamic";

/** One conversation: partner, listing context and the newest messages, loaded together. */
export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const page = await getConversationPage(id);
  if (!page) notFound();
  return <ChatIdWindow chatId={id} initial={page as any} />;
}
