import { describe, expect, it } from "vitest";
import type { GameStartStatus } from "./rooms-types";
import {
  describeStartTime,
  isStartInProgress,
  START_SILENCE_MS,
  START_SLOW_MS,
} from "./startStatus";

const at = (phase: GameStartStatus["phase"], extra: Partial<GameStartStatus> = {}) => ({
  phase,
  elapsedMs: 0,
  receivedAt: 1_000_000,
  ...extra,
});

describe("isStartInProgress", () => {
  it("counts every phase but FAILED", () => {
    expect(isStartInProgress(null)).toBe(false);
    expect(isStartInProgress(at("FAILED", { reason: "NO_HOST_AVAILABLE" }))).toBe(false);
    expect(isStartInProgress(at("RETRYING"))).toBe(true);
  });
});

describe("describeStartTime", () => {
  const now = 1_000_000;
  it("counts from the start of the start, not from when this browser joined", () => {
    expect(describeStartTime(at("LOADING_GAME", { elapsedMs: 6000 }), now + 1000)).toBe(
      "Everything is working. 7 seconds so far.",
    );
  });

  it("gives no time in the first second, and survives a clock that steps back", () => {
    expect(describeStartTime(at("STARTING"), now)).toBe("Everything is working.");
    expect(describeStartTime(at("STARTING"), now - 5000)).toBe("Everything is working.");
  });

  it.each(["WAITING_FOR_HOST", "RETRYING"] as const)(
    "does not say that everything works during %s",
    (phase) => {
      expect(describeStartTime(at(phase, { elapsedMs: 5000 }), now)).toBe(
        "Still working on it. 5 seconds so far.",
      );
    },
  );

  it("admits that a start is slow", () => {
    expect(describeStartTime(at("LOADING_GAME", { elapsedMs: START_SLOW_MS }), now)).toBe(
      "This is taking longer than usual, but it is still being worked on. 15 seconds so far.",
    );
  });

  it("does not claim that everything works once the server has gone quiet", () => {
    expect(describeStartTime(at("LOADING_GAME"), now + START_SILENCE_MS)).toBe(
      "No news from the server for 10 seconds. Still waiting.",
    );
  });
});
