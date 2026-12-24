import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { authWrapper, fakeAuth } from "../../test/authWrapper";
import { REGISTERED } from "../../test/fakeApi";
import { InviteStrip } from "./InviteStrip";

const wrapper = authWrapper(fakeAuth(REGISTERED));

describe("InviteStrip", () => {
  it("shows the code and shares it", async () => {
    const share = vi.fn();
    render(<InviteStrip roomId="r-1" inviteCode="K7" onShareInvite={share} />, { wrapper });
    expect(screen.getByText("K7")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Copy link" }));
    expect(share).toHaveBeenCalled();
  });

  it("offers no link without a code", () => {
    render(<InviteStrip roomId="r-1" onShareInvite={vi.fn()} />, { wrapper });
    expect(screen.queryByRole("button", { name: "Copy link" })).toBeNull();
    expect(screen.getByRole("button", { name: "Invite friends" })).toBeInTheDocument();
  });
});
