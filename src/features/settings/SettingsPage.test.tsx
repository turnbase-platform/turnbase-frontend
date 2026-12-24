import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FakeEventSource, REGISTERED, installFakeApi } from "../../test/fakeApi";
import { renderAt, where } from "../../test/renderApp";

const signedIn = {
  "GET /api/auth/session": { body: REGISTERED },
  "GET /api/notifications/unread-count": { body: { unreadCount: 0 } },
};

const account = {
  userId: "u-1",
  username: "alice",
  email: "alice@example.com",
  emailSource: "SELF",
  usernameChangeableAt: null,
  emailChangeableAt: null,
  authMethods: ["PASSWORD"],
  privacy: {
    profilePrivate: false,
    historyVisibility: "PUBLIC",
    statsVisibility: "PUBLIC",
    gamesVisibility: "PUBLIC",
    friendsVisibility: "PUBLIC",
    blockFriendRequests: false,
  },
};

async function openTab(name: string) {
  await userEvent.click(await screen.findByRole("tab", { name }));
}

beforeEach(() => {
  FakeEventSource.reset();
  vi.stubGlobal("EventSource", FakeEventSource);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.removeAttribute("data-cursor-effects");
  document.documentElement.removeAttribute("data-reduce-motion");
  vi.unstubAllGlobals();
});

describe("SettingsPage (VW-SET-001…007)", () => {
  it("VW-SET-003: changes the password", async () => {
    const api = installFakeApi({
      ...signedIn,
      "GET /api/users/me": { body: account },
      "POST /api/users/me/password": { status: 204 },
    });
    renderAt("/settings");

    await userEvent.type(
      await screen.findByLabelText("Current password", { exact: false }),
      "old-pass",
    );
    await userEvent.type(screen.getByLabelText(/^New password/), "new-pass-123");
    await userEvent.type(
      screen.getByLabelText("Confirm new password", { exact: false }),
      "new-pass-123",
    );
    await userEvent.click(screen.getByRole("button", { name: "Change password" }));

    await waitFor(() => {
      const call = api.calls.find(
        (entry) => entry.method === "POST" && entry.path === "/api/users/me/password",
      );
      expect(call?.body).toEqual({
        currentPassword: "old-pass",
        newPassword: "new-pass-123",
        confirmNewPassword: "new-pass-123",
      });
    });
  });

  it("VW-SET-004: an OAuth-only account gets an Add password form instead", async () => {
    installFakeApi({
      ...signedIn,
      "GET /api/users/me": { body: { ...account, authMethods: ["GOOGLE"] } },
    });
    renderAt("/settings");

    expect(
      await screen.findByRole("heading", { level: 3, name: "Add a password" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 3, name: "Change password" })).toBeNull();
    await openTab("Sign-in");
    expect(screen.queryByRole("link", { name: "Link Google account" })).toBeNull();
  });

  it("VW-SET-004: Link Google account is offered only when the deployment has Google", async () => {
    installFakeApi({
      ...signedIn,
      "GET /api/users/me": { body: account },
      "GET /api/auth/providers": { body: { google: true } },
    });
    renderAt("/settings");
    await openTab("Sign-in");

    expect(await screen.findByRole("link", { name: "Link Google account" })).toBeInTheDocument();
  });

  it("VW-SET-004: Link Google account is absent when Google is not configured", async () => {
    const api = installFakeApi({
      ...signedIn,
      "GET /api/users/me": { body: account },
      "GET /api/auth/providers": { body: { google: false } },
    });
    renderAt("/settings");
    await openTab("Sign-in");

    await screen.findByText("Password");
    await waitFor(() => {
      expect(api.calls.some((call) => call.path === "/api/auth/providers")).toBe(true);
    });
    expect(screen.queryByRole("link", { name: "Link Google account" })).toBeNull();
  });

  it("VW-SET-006a: each section visibility control is named on screen", async () => {
    installFakeApi({ ...signedIn, "GET /api/users/me": { body: account } });
    renderAt("/settings");
    await openTab("Privacy");

    for (const name of ["Game history", "Statistics", "Uploaded games", "Friends list"]) {
      expect(await screen.findByText(name)).toBeVisible();
    }
    expect(screen.getByRole("radiogroup", { name: "Game history visibility" })).toBeInTheDocument();
  });

  it("VW-SET-005: Remove is hidden with only one sign-in method linked", async () => {
    installFakeApi({
      ...signedIn,
      "GET /api/users/me": { body: account },
    });
    renderAt("/settings");
    await openTab("Sign-in");

    await screen.findByText("Password");
    expect(screen.queryByRole("button", { name: /^Remove/ })).toBeNull();
  });

  it("VW-SET-005: Remove is enabled with two sign-in methods linked", async () => {
    const api = installFakeApi({
      ...signedIn,
      "GET /api/users/me": { body: { ...account, authMethods: ["PASSWORD", "GOOGLE"] } },
      "DELETE /api/users/me/auth-methods/GOOGLE": { status: 204 },
    });
    renderAt("/settings");
    await openTab("Sign-in");

    expect(await screen.findAllByRole("button", { name: /^Remove/ })).toHaveLength(2);
    await userEvent.click(screen.getByRole("button", { name: "Remove Google" }));

    await waitFor(() => {
      expect(
        api.calls.some(
          (call) => call.method === "DELETE" && call.path === "/api/users/me/auth-methods/GOOGLE",
        ),
      ).toBe(true);
    });
  });

  it("VW-SET-006/006a: privacy toggle hides the per-section controls when private", async () => {
    const api = installFakeApi({
      ...signedIn,
      "GET /api/users/me": { body: account },
      "PATCH /api/users/me/privacy": {
        body: { ...account.privacy, profilePrivate: true },
      },
    });
    renderAt("/settings");
    await openTab("Privacy");

    expect(await screen.findAllByRole("radio", { name: "Public" })).toHaveLength(4);
    await userEvent.click(screen.getByRole("switch", { name: "Make my profile private" }));

    await waitFor(() => {
      expect(screen.queryAllByRole("radio", { name: "Public" })).toHaveLength(0);
    });
    expect(
      api.calls.some(
        (call) =>
          call.method === "PATCH" &&
          call.path === "/api/users/me/privacy" &&
          (call.body as Record<string, unknown>).profilePrivate === true,
      ),
    ).toBe(true);
  });

  it("VW-SET-007 / FR-ACCT-004: deleting the account is a confirmed, explicit action", async () => {
    const api = installFakeApi({
      ...signedIn,
      "GET /api/users/me": { body: account },
      "DELETE /api/users/me": { status: 204 },
      "POST /api/auth/logout": { status: 204 },
    });
    renderAt("/settings");
    await openTab("Delete account");

    await userEvent.type(await screen.findByLabelText(/^Confirm with your password/), "pw-123");
    await userEvent.click(screen.getByRole("button", { name: "Delete my account" }));
    // The action is gated behind an AlertDialog — clicking the opener alone must not call the API.
    expect(
      api.calls.some((call) => call.method === "DELETE" && call.path === "/api/users/me"),
    ).toBe(false);

    const dialog = await screen.findByRole("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete account" }));

    await waitFor(() => {
      expect(where()).toBe("/");
    });
    expect(
      api.calls.some((call) => call.method === "DELETE" && call.path === "/api/users/me"),
    ).toBe(true);
    expect(
      api.calls.find((call) => call.method === "DELETE" && call.path === "/api/users/me")?.body,
    ).toEqual({ currentPassword: "pw-123" });
  });

  it("IMP-M10-12: an email change sends the confirming password", async () => {
    const api = installFakeApi({
      ...signedIn,
      "GET /api/users/me": { body: account },
      "PATCH /api/users/me": { body: { username: "alice", email: "b@example.com" } },
    });
    renderAt("/settings");

    const email = await screen.findByLabelText(/^Email/);
    await userEvent.clear(email);
    await userEvent.type(email, "b@example.com");
    await userEvent.type(screen.getAllByLabelText(/^Confirm with your password/)[0], "pw-123");
    await userEvent.click(screen.getByRole("button", { name: "Save email" }));

    await waitFor(() => {
      expect(
        api.calls.find((call) => call.method === "PATCH" && call.path === "/api/users/me")?.body,
      ).toEqual({ email: "b@example.com", currentPassword: "pw-123" });
    });
  });

  it("a failed load shows an error with Retry, not a permanent Loading...", async () => {
    let calls = 0;
    installFakeApi({
      ...signedIn,
      "GET /api/users/me": () => (++calls === 1 ? { status: 500 } : { body: account }),
    });
    renderAt("/settings");

    expect(await screen.findByText("Could not load your account settings.")).toBeInTheDocument();
    expect(screen.queryByText("Loading...")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("button", { name: "Save username" })).toBeInTheDocument();
  });

  it("VW-SET-002: the email form is absent for an address bound to Google", async () => {
    installFakeApi({
      ...signedIn,
      "GET /api/users/me": {
        body: { ...account, authMethods: ["GOOGLE"], emailSource: "OAUTH" },
      },
    });
    renderAt("/settings");

    expect(await screen.findByRole("button", { name: "Save username" })).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Email/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Save email" })).toBeNull();
  });

  it("VW-SET-001: saves a new username, confirms it, and shows a field error from the server", async () => {
    const api = installFakeApi({
      ...signedIn,
      "GET /api/users/me": { body: account },
      "PATCH /api/users/me": (call) =>
        (call.body as { username: string }).username === "taken"
          ? {
              status: 400,
              body: {
                type: "about:blank",
                title: "Bad Request",
                status: 400,
                errors: [{ field: "username", message: "That username is not allowed." }],
              },
            }
          : { body: { ...account, username: "alice2" } },
    });
    renderAt("/settings");

    const input = await screen.findByLabelText(/^Username/);
    await userEvent.clear(input);
    await userEvent.type(input, "taken");
    await userEvent.click(screen.getByRole("button", { name: "Save username" }));
    expect(await screen.findByText("That username is not allowed.")).toBeInTheDocument();

    await userEvent.clear(input);
    await userEvent.type(input, "alice2");
    await userEvent.click(screen.getByRole("button", { name: "Save username" }));
    expect((await screen.findAllByText("Username updated.")).length).toBeGreaterThan(0);
    expect(
      api.calls.filter((call) => call.method === "PATCH" && call.path === "/api/users/me"),
    ).toHaveLength(2);
  });

  it("coming back from the Google link opens the Sign-in tab", async () => {
    installFakeApi({
      ...signedIn,
      "GET /api/users/me": { body: account },
      "POST /api/users/me/auth-methods/google": { body: { authMethods: ["PASSWORD", "GOOGLE"] } },
    });
    renderAt("/settings?linkGoogle=1");

    expect(await screen.findByRole("tab", { name: "Sign-in" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(await screen.findByRole("heading", { name: "Sign-in methods" })).toBeInTheDocument();
  });

  it("FR-THM-001: Appearance is kept in the browser and never reaches the API", async () => {
    const api = installFakeApi({ ...signedIn, "GET /api/users/me": { body: account } });
    renderAt("/settings");
    await openTab("Appearance");
    const before = api.calls.length;

    await userEvent.click(screen.getByRole("switch", { name: "Reduce motion" }));
    await userEvent.click(screen.getByRole("switch", { name: "Cursor effects" }));
    await userEvent.click(
      within(screen.getByRole("tabpanel")).getByRole("radio", { name: "Dark" }),
    );

    expect(localStorage.getItem("turnbase.reduceMotion")).toBe("on");
    expect(localStorage.getItem("turnbase.cursorEffects")).toBe("off");
    expect(localStorage.getItem("turnbase.appearance")).toBe("dark");
    expect(api.calls).toHaveLength(before);
  });
});
