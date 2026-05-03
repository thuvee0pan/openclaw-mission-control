import { MissionControlClient } from "@/components/mission-control/client";
import { getMissionControlState } from "@/lib/mission-control";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const state = await getMissionControlState();
  return <MissionControlClient initialState={state} screen="calendar" />;
}
