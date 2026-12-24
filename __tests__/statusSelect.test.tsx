import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, expect, test, vi } from "vitest";
import { StatusSelect } from "@/components/StatusSelect";
import { installRadixSupport } from "./helpers/radix";

beforeAll(installRadixSupport);

const combobox = () => screen.getByRole<HTMLButtonElement>("combobox");

test("別のステータスを選んだ場合、選んだ値が通知される", () => {
  const onChange = vi.fn();
  render(<StatusSelect id="status" value="todo" onChange={onChange} />);
  expect(combobox().textContent).toContain("Todo");

  fireEvent.keyDown(combobox(), { key: "ArrowDown" });
  fireEvent.keyDown(screen.getByRole("option", { name: "Done" }), {
    key: "Enter",
  });

  expect(onChange).toHaveBeenCalledWith("done");
});

test("無効の場合、開けない", () => {
  render(<StatusSelect id="status" value="todo" disabled onChange={() => {}} />);

  expect(combobox().disabled).toBe(true);
});
