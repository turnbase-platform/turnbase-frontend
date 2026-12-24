import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { GameStartProgress } from "./GameStartProgress";
import { START_STEPS } from "./startStatus";

describe("GameStartProgress", () => {
  it("names every step before a start, and marks none", () => {
    render(<GameStartProgress step={null} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(START_STEPS.length);
    expect(screen.queryByRole("listitem", { current: "step" })).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it.each([0, 1, 2])("marks step %i and puts the spinner there", (step) => {
    render(<GameStartProgress step={step} />);
    const current = screen.getByRole("listitem", { current: "step" });
    expect(current).toHaveTextContent(START_STEPS[step] ?? "");
    expect(within(current).getByRole("status", { name: "Starting the game" })).toBeInTheDocument();
    const states = screen.getAllByRole("listitem").map((item) => item.dataset.state);
    expect(states.filter((state) => state === "done")).toHaveLength(step);
  });
});
