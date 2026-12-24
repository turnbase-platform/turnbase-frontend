import type { GameStartFailureReason, GameStartPhase, GameStartStatus } from "./rooms-types";

/** A status and when it arrived, by this browser's clock. */
export interface ReceivedStartStatus extends GameStartStatus {
  receivedAt: number;
}

/** `START_GAME` is still being worked on: the lobby shows progress and offers no second Start. */
export function isStartInProgress(status: GameStartStatus | null): boolean {
  return status !== null && status.phase !== "FAILED";
}

/** The steps of every start, in order. The lobby shows them before a start too, as what will happen. */
export const START_STEPS = ["Find a game server", "Set up the game", "Open the game"] as const;

/** What is happening while each of those steps is the current one. */
export const START_STEP_TITLE = [
  "Finding a game server",
  "Setting up the game",
  "Opening the game on your screen",
] as const;

/** The step a phase belongs to. The last step is the browser's own and has no phase. */
export const START_PHASE_STEP: Record<Exclude<GameStartPhase, "FAILED">, number> = {
  STARTING: 0,
  WAITING_FOR_HOST: 0,
  LOADING_GAME: 1,
  RETRYING: 0,
};

/** Said under the title when there is something to explain. */
export const START_PHASE_NOTE: Partial<Record<GameStartPhase, string>> = {
  WAITING_FOR_HOST:
    "Waiting for a game server to come online. This is normal right after the platform has started.",
  RETRYING: "The game server did not answer. Trying again.",
};

/** Three missed repeats: "everything is working" is no longer something we know. */
export const START_SILENCE_MS = 10_000;
/** A start that finds a booted sandbox takes under a second, and a cold one a few. */
export const START_SLOW_MS = 15_000;
/** Entering a room is instant unless something holds it, and only a game start holds it this long. */
export const ENTRY_SLOW_MS = 3_000;

const seconds = (ms: number) => {
  const whole = Math.floor(ms / 1000);
  return `${String(whole)} ${whole === 1 ? "second" : "seconds"}`;
};

/** The reassurance line. It claims only what the last message from the server supports. */
export function describeStartTime(status: ReceivedStartStatus, now: number): string {
  const silence = Math.max(0, now - status.receivedAt);
  if (silence >= START_SILENCE_MS)
    return `No news from the server for ${seconds(silence)}. Still waiting.`;
  const elapsed = status.elapsedMs + silence;
  // While there is something to explain, "everything" would be claiming too much.
  const working = START_PHASE_NOTE[status.phase]
    ? "Still working on it."
    : "Everything is working.";
  if (elapsed < 1000) return working;
  const soFar = `${seconds(elapsed)} so far.`;
  return elapsed >= START_SLOW_MS
    ? `This is taking longer than usual, but it is still being worked on. ${soFar}`
    : `${working} ${soFar}`;
}

/** What went wrong and what to do about it, per failure reason. */
export const START_FAILURE_TEXT: Record<GameStartFailureReason, string> = {
  NO_HOST_AVAILABLE:
    "No game server is available right now. It may still be starting. Try again in a minute.",
  HOST_UNRESPONSIVE:
    "The game server did not respond and has been set aside. Try again in a minute.",
  SESSION_CREATION_FAILED: "The game could not be set up. Try again.",
};

export function describeStartFailure(reason: GameStartFailureReason | undefined): string {
  return reason ? START_FAILURE_TEXT[reason] : "The game could not be started. Try again.";
}
