import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SearchBar } from "./SearchBar";

describe("SearchBar", () => {
  it("should call onSubmit with the typed city when the form is submitted", async () => {
    const handleSubmit = vi.fn();
    render(<SearchBar onSubmit={handleSubmit} />);

    const input = screen.getByLabelText(/search for a city/i);
    await userEvent.type(input, "Tokyo");
    await userEvent.click(screen.getByRole("button", { name: /search/i }));

    expect(handleSubmit).toHaveBeenCalledWith("Tokyo");
  });

  it("should not call onSubmit when input is empty", async () => {
    const handleSubmit = vi.fn();
    render(<SearchBar onSubmit={handleSubmit} />);

    const button = screen.getByRole("button", { name: /search/i });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it("should show a geolocation suggestion and submit it on click", async () => {
    const handleSubmit = vi.fn();
    render(<SearchBar onSubmit={handleSubmit} suggestion="Lisbon" />);

    const suggestionButton = screen.getByRole("button", { name: /use my location/i });
    await userEvent.click(suggestionButton);

    expect(handleSubmit).toHaveBeenCalledWith("Lisbon");
  });
});
