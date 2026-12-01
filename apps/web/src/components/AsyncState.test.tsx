import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AsyncState from "./AsyncState";

describe("AsyncState", () => {
  it("marks loading as a polite busy status", () => {
    render(<AsyncState kind="loading" title="Loading versions" />);
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(status).toHaveAttribute("aria-busy", "true");
  });

  it("marks failures as an alert and offers retry", () => {
    const retry = vi.fn();
    render(
      <AsyncState kind="error" title="Could not load" detail="503" actionLabel="Retry" onAction={retry} />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load");
    expect(screen.getByRole("alert")).toHaveTextContent("503");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it("announces an empty region without an alert role", () => {
    render(<AsyncState kind="empty" title="No versions yet" />);
    expect(screen.getByRole("status")).toHaveTextContent("No versions yet");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
