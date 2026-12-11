import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import ProfileSettings from "./index";

jest.mock("../../utils/apiFetch", () => ({
  apiFetch: jest.fn(() =>
    Promise.resolve({
      ok: true,
      json: async () => ({}),
    })
  ),
}));

describe("ProfileSettings push/pop navigation", () => {
  beforeEach(() => {
    jest
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation((cb) => window.setTimeout(() => cb(Date.now()), 0));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("opens a full-page option with a right-to-left push and pops back with the back control", async () => {
    render(
      <ProfileSettings
        open
        onClose={() => {}}
        user={{ email: "e2e@example.com", instagram: "" }}
      />
    );

    await waitFor(() => {
      expect(document.querySelector(".pp-settings")).toHaveClass("is-entered");
    });

    const root = document.querySelector(".pp-settings");
    expect(root.querySelector(".pp-settings__backdrop")).toBeNull();
    expect(root.querySelector(".pp-settings__sheet")).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Settings and activity" })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Social links/i }));

    await waitFor(() => {
      expect(root).toHaveClass("is-pushed");
    });
    expect(
      screen.getByRole("heading", { name: "Social links" })
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Back")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Back"));

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 400));
    });

    expect(root).not.toHaveClass("is-pushed");
    expect(
      screen.getByRole("heading", { name: "Settings and activity" })
    ).toBeInTheDocument();
  });

  it("keeps every settings option on the same full-page push surface", async () => {
    render(
      <ProfileSettings
        open
        onClose={() => {}}
        user={{ email: "e2e@example.com" }}
      />
    );

    await waitFor(() => {
      expect(document.querySelector(".pp-settings")).toHaveClass("is-entered");
    });

    const options = [
      "Change email",
      "Complete your profile",
      "Change password",
      "Edit bio & details",
      "Edit photos",
      "Fun questions",
      "Notifications",
      "Privacy & safety",
    ];

    for (const label of options) {
      fireEvent.click(screen.getByRole("button", { name: new RegExp(label, "i") }));

      await waitFor(() => {
        expect(document.querySelector(".pp-settings")).toHaveClass("is-pushed");
      });
      expect(document.querySelector(".pp-settings__backdrop")).toBeNull();

      fireEvent.click(screen.getByLabelText("Back"));
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 400));
      });
      expect(document.querySelector(".pp-settings")).not.toHaveClass("is-pushed");
    }
  });
});
