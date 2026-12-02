import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Dialog from "./Dialog";

function Harness({
  open,
  onClose,
  closeOnEscape = true,
}: {
  open: boolean;
  onClose: () => void;
  closeOnEscape?: boolean;
}) {
  return (
    <>
      <button type="button">opener</button>
      <Dialog
        open={open}
        onClose={onClose}
        className="modal"
        closeOnEscape={closeOnEscape}
        ariaLabel="Test dialog"
      >
        <h2>Dialog heading</h2>
        <input aria-label="first field" />
        <button type="button">last action</button>
      </Dialog>
    </>
  );
}

describe("Dialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders dialog semantics and an accessible name", () => {
    render(<Harness open onClose={vi.fn()} />);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("aria-labelledby");
    expect(screen.getByText("Dialog heading")).toHaveAttribute("id");
  });

  it("moves focus inside and restores it to the opener on close", async () => {
    const trigger = document.createElement("button");
    trigger.textContent = "before";
    document.body.appendChild(trigger);
    trigger.focus();

    const { rerender } = render(<Harness open onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByLabelText("first field")).toHaveFocus());
    rerender(<Harness open={false} onClose={vi.fn()} />);
    await waitFor(() => expect(trigger).toHaveFocus());
    trigger.remove();
  });

  it("closes on Escape and contains Tab focus", async () => {
    const onClose = vi.fn();
    render(<Harness open onClose={onClose} />);
    await waitFor(() => expect(screen.getByLabelText("first field")).toHaveFocus());

    const last = screen.getByRole("button", { name: "last action" });
    last.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(screen.getByLabelText("first field")).toHaveFocus();

    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(last).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("does not close on Escape when disabled", () => {
    const onClose = vi.fn();
    render(<Harness open onClose={onClose} closeOnEscape={false} />);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes when the backdrop is clicked but not when the surface is clicked", () => {
    const onClose = vi.fn();
    render(<Harness open onClose={onClose} />);
    fireEvent.click(screen.getByRole("dialog"));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(document.querySelector(".modal-backdrop")!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
