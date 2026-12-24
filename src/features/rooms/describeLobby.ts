import { unmetStartConditions } from "./roomRules";
import type { RoomErrorEnvelope, RoomStateSnapshot } from "./rooms-types";
import {
  describeStartFailure,
  isStartInProgress,
  START_PHASE_NOTE,
  START_PHASE_STEP,
  START_STEP_TITLE,
  START_STEPS,
  type ReceivedStartStatus,
} from "./startStatus";

export interface LobbyStatusText {
  tone: "neutral" | "warning" | "error";
  title: string;
  /** Sentences under the title. */
  detail: string[];
  /** Index into `START_STEPS` of the step under way, or `null` when no start is. */
  step: number | null;
}

export interface LobbyStatusInput {
  snapshot: RoomStateSnapshot;
  userId: string | null;
  minPlayers: number;
  connected: boolean;
  startStatus: ReceivedStartStatus | null;
  /** The game has started and is loading in this browser. */
  opening: boolean;
  lastError: RoomErrorEnvelope["payload"] | null;
}

const NOT_STARTED = "The game did not start";

function describeError(error: RoomErrorEnvelope["payload"]): { title: string; detail: string } {
  switch (error.code) {
    case "START_CONDITIONS_NOT_MET":
      return { title: NOT_STARTED, detail: "Not every start condition is met yet." };
    case "GAME_START_FAILED":
      // The server words this per reason, and says what to do about it.
      return { title: NOT_STARTED, detail: error.message };
    default:
      return { title: "That did not work", detail: error.message };
  }
}

/** What the viewer is waiting for, or can do, while nothing is wrong and no start is under way. */
function describeWaiting({ snapshot, userId }: LobbyStatusInput, unmet: string[]) {
  if (userId === snapshot.hostId)
    return unmet.length > 0
      ? { title: "Waiting for players", detail: unmet }
      : { title: "Ready to start", detail: ["Everyone is here and ready. Start when you like."] };
  const me = snapshot.players.find((player) => player.playerId === userId);
  if (me && !me.ready)
    return {
      title: "Are you ready?",
      detail: ["The host can start the game once every player is ready."],
    };
  return {
    title: "Waiting for the host to start the game",
    detail: [me ? "You are ready." : "You will watch the game from here."],
  };
}

/**
 * The one thing the lobby's status card says. Everything that used to appear above the lobby as a
 * banner or a card of its own is a value of this, so nothing on the screen has to make room for it.
 */
export function describeLobby(input: LobbyStatusInput): LobbyStatusText {
  const { snapshot, userId, minPlayers, connected, startStatus, opening, lastError } = input;
  const running = isStartInProgress(startStatus) ? startStatus : null;
  const step = opening
    ? START_STEPS.length - 1
    : running && running.phase !== "FAILED"
      ? START_PHASE_STEP[running.phase]
      : null;

  if (!connected)
    return {
      tone: "warning",
      title: "Connection lost",
      detail: ["Reconnecting. The room will refresh when it is back."],
      step,
    };
  if (step !== null) {
    const note = opening
      ? "The game is ready. Your browser is loading it."
      : running && START_PHASE_NOTE[running.phase];
    return {
      tone: "neutral",
      title: START_STEP_TITLE[step] ?? "",
      detail: note ? [note] : [],
      step,
    };
  }

  const unmet = userId === snapshot.hostId ? unmetStartConditions(snapshot, minPlayers) : [];
  if (lastError) {
    const { title, detail } = describeError(lastError);
    // The reasons Start is disabled stay readable next to what went wrong.
    return { tone: "error", title, detail: [detail, ...unmet], step };
  }
  // The host is told by the unicast `GAME_START_FAILED` above, which carries the same reason.
  if (startStatus?.phase === "FAILED" && userId !== snapshot.hostId)
    return {
      tone: "error",
      title: NOT_STARTED,
      detail: [describeStartFailure(startStatus.reason)],
      step,
    };
  return { tone: "neutral", ...describeWaiting(input, unmet), step };
}
