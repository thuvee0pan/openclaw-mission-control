import { getMissionControlState } from "@/lib/mission-control";

export const dynamic = "force-dynamic";

export async function GET() {
  const state = await getMissionControlState();
  return Response.json(state, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
