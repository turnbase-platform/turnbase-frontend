import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { authWrapper, fakeAuth } from "../../test/authWrapper";
import { REGISTERED } from "../../test/fakeApi";
import { openRoomConnection, type RoomConnection } from "./roomSocket";
import { useRoomConnection } from "./useRoomConnection";

vi.mock("./roomSocket", () => ({ openRoomConnection: vi.fn() }));

const wrapper = authWrapper(fakeAuth(REGISTERED));

function setup() {
  const { result } = renderHook(() => useRoomConnection("r-1", null), { wrapper });
  const handlers = vi.mocked(openRoomConnection).mock.lastCall?.[3];
  if (!handlers) throw new Error("the hook opened no connection");
  return { result, handlers: handlers as Required<typeof handlers> };
}

beforeEach(() => {
  vi.mocked(openRoomConnection)
    .mockReset()
    .mockReturnValue({ close: vi.fn(), setMembership: vi.fn() } as unknown as RoomConnection);
});

describe("useRoomConnection, start progress (VW-RLOBBY-018)", () => {
  it("stamps a status with when it arrived", () => {
    const { result, handlers } = setup();
    const before = Date.now();
    act(() => {
      handlers.onStartStatus({ phase: "LOADING_GAME", elapsedMs: 3000 });
    });
    expect(result.current.startStatus).toMatchObject({ phase: "LOADING_GAME", elapsedMs: 3000 });
    expect(result.current.startStatus?.receivedAt).toBeGreaterThanOrEqual(before);
  });

  it("forgets the start when the connection drops, so a dead server cannot freeze the lobby", () => {
    const { result, handlers } = setup();
    act(() => {
      handlers.onConnectionChange(true);
      handlers.onStartStatus({ phase: "LOADING_GAME", elapsedMs: 0 });
    });
    act(() => {
      handlers.onConnectionChange(false);
    });
    expect(result.current.startStatus).toBeNull();
  });

  it("clears the last attempt's error when a new start begins, and not on its later phases", () => {
    const { result, handlers } = setup();
    const error = { code: "GAME_START_FAILED", message: "No game server." } as Parameters<
      typeof handlers.onError
    >[0];
    act(() => {
      handlers.onError(error);
      handlers.onStartStatus({ phase: "LOADING_GAME", elapsedMs: 0 });
    });
    expect(result.current.lastError).toEqual(error);
    act(() => {
      handlers.onStartStatus({ phase: "STARTING", elapsedMs: 0 });
    });
    expect(result.current.lastError).toBeNull();
  });
});
