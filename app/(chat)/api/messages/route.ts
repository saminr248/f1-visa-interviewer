import { auth } from "@/app/(auth)/auth";
import type { ApplicantContext } from "@/lib/ai/prompts";
import {
  getChatById,
  getInterviewSessionByChatId,
  getMessagesByChatId,
} from "@/lib/db/queries";
import { convertToUIMessages } from "@/lib/utils";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const chatId = searchParams.get("chatId");

  if (!chatId) {
    return Response.json({ error: "chatId required" }, { status: 400 });
  }

  const [session, chat, messages, interview] = await Promise.all([
    auth(),
    getChatById({ id: chatId }),
    getMessagesByChatId({ id: chatId }),
    getInterviewSessionByChatId({ chatId }),
  ]);

  if (!chat) {
    return Response.json({
      messages: [],
      visibility: "private",
      userId: null,
      isReadonly: false,
      interview: null,
    });
  }

  if (
    chat.visibility === "private" &&
    (!session?.user || session.user.id !== chat.userId)
  ) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  const isReadonly = !session?.user || session.user.id !== chat.userId;

  const applicant = (interview?.applicantContext ?? {}) as Partial<ApplicantContext>;
  const intakeComplete = Boolean(applicant.fullName);

  return Response.json({
    messages: convertToUIMessages(messages),
    visibility: chat.visibility,
    userId: chat.userId,
    isReadonly,
    interview: interview
      ? {
          id: interview.id,
          status: interview.status,
          intakeComplete,
        }
      : null,
  });
}
