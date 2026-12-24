import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RoomHeader } from "./RoomHeader";

describe("RoomHeader", () => {
  it("names the game and who can join, and leads back and out", async () => {
    const leave = vi.fn();
    render(<RoomHeader gameId="g-1" gameName="Tic-Tac-Toe" visibility="PUBLIC" onLeave={leave} />);
    expect(screen.getByRole("heading", { level: 1, name: "Tic-Tac-Toe" })).toBeInTheDocument();
    expect(screen.getByText("Public")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Rooms" })).toHaveAttribute("href", "/rooms");
    await userEvent.click(screen.getByRole("button", { name: "Leave room" }));
    expect(leave).toHaveBeenCalled();
  });

  it("shows no chip when the room's visibility is unknown", () => {
    render(<RoomHeader gameId="g-1" gameName="Tic-Tac-Toe" onLeave={vi.fn()} />);
    expect(screen.queryByText("Public")).toBeNull();
  });
});
