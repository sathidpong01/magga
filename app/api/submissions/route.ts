import { NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/auth-helpers";
import {
  createSubmission,
  findSubmittedRequest,
  remainingSubmissions,
  submissionSchema,
  SubmissionConflictError,
  SubmissionQuotaError,
} from "@/lib/submissions";
import { z } from "zod";

const createInput = submissionSchema.extend({ requestId: z.uuid().optional() });

export async function GET(req: Request) {
  const result = await authenticateRequest(req, { fresh: true });
  if (!result.ok) return result.response;
  const userId = result.caller.user.id;
  const requestId = new URL(req.url).searchParams.get("requestId");
  const previous =
    requestId && z.uuid().safeParse(requestId).success
      ? await findSubmittedRequest(userId, requestId)
      : null;
  return NextResponse.json(
    { remaining: await remainingSubmissions(userId), submissionId: previous?.id ?? null },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(req: Request) {
  try {
    const result = await authenticateRequest(req);
    if (!result.ok) return result.response;
    const parsed = createInput.safeParse(await req.json());
    if (!parsed.success)
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    if (parsed.data.authorId && parsed.data.authorProposal)
      return NextResponse.json({ error: "กรุณาเลือกผู้แต่งเพียงรายการเดียว" }, { status: 400 });
    const { requestId, ...data } = parsed.data;
    const submission = await createSubmission(result.caller.user.id, data, requestId);
    return NextResponse.json({ success: true, submissionId: submission.id });
  } catch (error) {
    if (error instanceof SubmissionConflictError)
      return NextResponse.json({ error: "กรุณาเปิดฟอร์มใหม่" }, { status: 409 });
    if (error instanceof SubmissionQuotaError)
      return NextResponse.json({ error: error.message }, { status: 429 });
    if (error instanceof SyntaxError)
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    console.error("Submission failed");
    return NextResponse.json(
      { error: "Failed to submit manga. Please try again later." },
      { status: 500 }
    );
  }
}
