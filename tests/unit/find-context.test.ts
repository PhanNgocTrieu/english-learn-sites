import { expect, test } from "vitest";
import { findContext } from "@/components/review/find-context";

test("lấy câu có chứa từ, không phân biệt chữ hoa", () => {
  const text = "Dear staff,\nThe office opens at 9 a.m. Please Submit the form by Friday. Thank you.";
  expect(findContext([text], "submit")).toBe("Please Submit the form by Friday.");
});

test("không lấy nhầm phần giữa của một từ khác", () => {
  expect(findContext(["The artist left. A piece of art is here."], "art")).toBe("A piece of art is here.");
});

test("đổi chỗ trống thành gạch dưới; không thấy từ thì để trống", () => {
  expect(findContext(["We [[1]] the report today."], "report")).toBe("We ______ the report today.");
  expect(findContext(["Nothing here."], "report")).toBe("");
});
