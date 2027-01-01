import { existsSync, readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { commonGuides, roleGuides } from "./guide";

const guides = [...commonGuides, ...roleGuides.flatMap(({ guides }) => guides)];
const images = guides.flatMap(({ steps }) =>
  steps.flatMap(({ image }) => (image ? [`${image}.jpg`] : [])),
);

test("使い方の画像がすべてあり、使わない画像が残っていない", () => {
  expect(existsSync("public/guide")).toBe(true);
  expect(readdirSync("public/guide").sort()).toEqual([...images, "en"].sort());
  expect(readdirSync("public/guide/en").sort()).toEqual([...images].sort());
});

test("使い方の見出しの番号が重ならない", () => {
  expect(new Set(guides.map(({ id }) => id)).size).toBe(guides.length);
});
