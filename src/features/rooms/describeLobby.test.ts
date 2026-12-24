import { describe, expect, it } from "vitest";
import { describeLobby, type LobbyStatusInput } from "./describeLobby";
import type { RoomStateSnapshot } from "./rooms-types";
import { START_FAILURE_TEXT } from "./startStatus";

const player = (playerId: string, ready: boolean) => ({
  playerId,
  username: playerId,
  ready,
  connected: true,
});

const room = (...others: ReturnType<typeof player>[]) =>
  ({
    hostId: "host",
    players: [player("host", false), ...others],
    aiPlayers: [],
    spectators: [],
  }) as unknown as RoomStateSnapshot;

const say = (over: Partial<LobbyStatusInput> = {}) =>
  describeLobby({
    snapshot: room(player("bob", true)),
    userId: "host",
    minPlayers: 2,
    connected: true,
    startStatus: null,
    opening: false,
    lastError: null,
    ...over,
  });
const started = (phase: "STARTING" | "WAITING_FOR_HOST" | "LOADING_GAME" | "RETRYING") => ({
  startStatus: { phase, elapsedMs: 0, receivedAt: 0 },
});
const failed = {
  startStatus: {
    phase: "FAILED",
    reason: "HOST_UNRESPONSIVE",
    elapsedMs: 0,
    receivedAt: 0,
  },
} as const;

describe("describeLobby", () => {
  it("tells the host what is missing, in one sentence per reason", () => {
    expect(say({ snapshot: room() }).detail).toEqual([
      "The game needs at least 2 players; 1 joined.",
    ]);
    expect(say({ snapshot: room(player("bob", false)) }).detail).toEqual(["bob is not ready."]);
    expect(say({ snapshot: room(player("bob", false), player("carol", false)) }).detail).toEqual([
      "bob and carol are not ready.",
    ]);
    const four = ["a", "b", "c", "d"].map((name) => player(name, false));
    expect(say({ snapshot: room(...four) }).detail).toEqual(["a, b and 2 more are not ready."]);
    expect(say()).toMatchObject({ title: "Ready to start", tone: "neutral", step: null });
  });

  it("tells a player whether the room waits for them, and a spectator that it does not", () => {
    const unready = room(player("bob", false));
    expect(say({ userId: "bob", snapshot: unready }).title).toBe("Are you ready?");
    expect(say({ userId: "bob" }).title).toBe("Waiting for the host to start the game");
    expect(say({ userId: "watcher" }).detail).toEqual(["You will watch the game from here."]);
  });

  it.each([
    ["STARTING", 0, "Finding a game server"],
    ["WAITING_FOR_HOST", 0, "Finding a game server"],
    ["RETRYING", 0, "Finding a game server"],
    ["LOADING_GAME", 1, "Setting up the game"],
  ] as const)("says what %s means, to everyone", (phase, step, title) => {
    for (const userId of ["host", "bob", "watcher"])
      expect(say({ userId, ...started(phase) })).toMatchObject({ step, title });
  });

  it("explains a wait and a retry", () => {
    expect(say(started("WAITING_FOR_HOST")).detail[0]).toMatch(/to come online/);
    expect(say(started("RETRYING")).detail[0]).toMatch(/did not answer/);
  });

  it("moves to the last step while this browser loads the game", () => {
    expect(say({ opening: true })).toMatchObject({
      step: 2,
      title: "Opening the game on your screen",
    });
  });

  it("gives a failed start's reason to everyone once", () => {
    expect(say({ userId: "bob", ...failed })).toEqual({
      tone: "error",
      title: "The game did not start",
      detail: [START_FAILURE_TEXT.HOST_UNRESPONSIVE],
      step: null,
    });
    const lastError = { code: "GAME_START_FAILED", message: "No server.", details: {} };
    expect(say({ ...failed, lastError }).detail).toEqual(["No server."]);
  });

  it("keeps the reason Start is disabled next to an error", () => {
    const lastError = { code: "GAME_START_FAILED", message: "No server.", details: {} };
    expect(say({ lastError, snapshot: room(player("bob", false)) }).detail).toEqual([
      "No server.",
      "bob is not ready.",
    ]);
  });

  it("puts a lost connection before everything else, without forgetting the game that loads", () => {
    expect(say({ connected: false, opening: true })).toMatchObject({
      tone: "warning",
      title: "Connection lost",
      step: 2,
    });
  });
});
