import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { authWrapper, fakeAuth } from "../../test/authWrapper";
import { REGISTERED } from "../../test/fakeApi";
import { RoomSessionView } from "./RoomSessionView";
import type { RoomStateSnapshot } from "./rooms-types";
import type { RoomSession } from "./useRoomSession";

const mounts = vi.fn();
vi.mock("../game/GameFrame", async () => {
  const { useEffect } = await import("react");
  return {
    GameFrame: ({ hidden }: { hidden?: boolean }) => {
      useEffect(() => {
        mounts();
      }, []);
      return <div data-hidden={hidden}>frame</div>;
    },
  };
});

const snapshot = (over: Partial<RoomStateSnapshot> = {}) =>
  ({
    roomId: "r-1",
    state: "LOBBY",
    gameName: "Tic-Tac-Toe",
    hostId: REGISTERED.userId,
    players: [
      {
        playerId: REGISTERED.userId,
        username: "alice",
        teamId: null,
        ready: false,
        connected: true,
      },
    ],
    aiPlayers: [],
    disconnectedPlayers: [],
    spectators: [],
    spectatorCapacity: 0,
    spectatingEnabled: false,
    teams: [],
    parameters: {},
    ...over,
  }) as unknown as RoomStateSnapshot;

const session = (over: Partial<RoomSession> = {}) =>
  ({
    snapshot: snapshot(),
    connection: { sendHostCommand: vi.fn(), sendChatMessage: vi.fn() },
    connected: true,
    ended: null,
    game: null,
    opening: false,
    gameOpened: vi.fn(),
    userId: REGISTERED.userId,
    chatMessages: [],
    lastError: null,
    gameStalled: false,
    minPlayers: 2,
    maxPlayers: 4,
    leave: vi.fn(),
    shareInvite: vi.fn(),
    returnToLobby: vi.fn(),
    ...over,
  }) as unknown as RoomSession;

const Wrapper = authWrapper(fakeAuth(REGISTERED));
const view = (s: RoomSession) => render(<RoomSessionView session={s} />, { wrapper: Wrapper });

describe("RoomSessionView", () => {
  it("shows the lobby for a room that has not started", () => {
    view(session());
    expect(screen.getByRole("heading", { level: 1, name: "Tic-Tac-Toe" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Start game" })).toBeTruthy();
  });

  it("shows the game while a session is on screen", () => {
    view(
      session({
        snapshot: snapshot({ state: "IN_PROGRESS" }),
        game: { sessionId: "s-1", gameFrontendUrl: "https://g.example/" },
      }),
    );
    expect(screen.getByText("frame")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Start game" })).toBeNull();
  });

  it("keeps the lobby while the game loads behind it, then shows the same frame", () => {
    mounts.mockClear();
    const started = {
      snapshot: snapshot({ state: "IN_PROGRESS" }),
      game: { sessionId: "s-1", gameFrontendUrl: "https://g.example/" },
    };
    const { rerender } = view(session({ ...started, opening: true }));
    expect(screen.getByText("Opening the game on your screen")).toBeTruthy();
    expect(screen.getByText("frame")).toHaveAttribute("data-hidden", "true");
    expect(screen.queryByRole("button", { name: "Room menu" })).toBeNull();
    // Leaving a game asks first, and the lobby's button does not.
    expect(screen.getByRole("button", { name: "Leave room" })).toBeDisabled();

    rerender(<RoomSessionView session={session(started)} />);
    expect(screen.queryByText("Opening the game on your screen")).toBeNull();
    expect(screen.getByText("frame")).toHaveAttribute("data-hidden", "false");
    expect(screen.getByRole("button", { name: "Room menu" })).toBeTruthy();
    expect(mounts).toHaveBeenCalledTimes(1);
  });

  it("waits for the first snapshot", () => {
    view(session({ snapshot: null }));
    expect(screen.getByText("Loading the room...")).toBeTruthy();
  });

  it("warns that the connection dropped", () => {
    view(session({ connected: false }));
    expect(screen.getByText("Connection lost")).toBeTruthy();
  });

  it.each([
    ["KICKED", "The host removed you from this room."],
    ["CLOSED", "This room has been closed."],
  ])("a %s room replaces the screen with its notice", (kind, text) => {
    view(session({ ended: { kind } as RoomSession["ended"] }));
    expect(screen.getByText(text)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Browse active rooms" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Leave room" })).toBeNull();
  });
});
