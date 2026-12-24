import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import type { LobbyStatusText } from "./describeLobby";
import { LobbyStatus } from "./LobbyStatus";

const status = (over: Partial<LobbyStatusText> = {}): LobbyStatusText => ({
  tone: "neutral",
  title: "Setting up the game",
  detail: [],
  step: 1,
  ...over,
});

afterEach(() => {
  vi.useRealTimers();
});

describe("LobbyStatus", () => {
  it("keeps the steps on screen whatever it says", () => {
    const { rerender } = render(
      <LobbyStatus status={status({ title: "Ready to start", step: null })} running={null} />,
    );
    expect(screen.getByRole("list", { name: "Game start progress" })).toBeInTheDocument();
    rerender(
      <LobbyStatus
        status={status({ tone: "error", title: "The game did not start", step: null })}
        running={null}
      />,
    );
    expect(screen.getByRole("list", { name: "Game start progress" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Room status" })).toHaveAttribute(
      "data-tone",
      "error",
    );
  });

  it("announces a change of state but not each second of the count", () => {
    vi.useFakeTimers({ now: 1_000_000 });
    render(
      <LobbyStatus
        status={status()}
        running={{ phase: "LOADING_GAME", elapsedMs: 0, receivedAt: 1_000_000 }}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByText("Setting up the game").closest("[aria-live]")).not.toBeNull();
    const time = screen.getByText("Everything is working. 4 seconds so far.");
    expect(time.closest("[aria-live]")).toBeNull();
  });
});
