import assert from "node:assert/strict";
import test from "node:test";
import { filterCommands } from "../demo/command.ts";

const items = [
  { id: "home", label: "Home", hint: "Console", run() {} },
  { id: "sig-1", label: "Brand kit signature", hint: "Edit design", run() {} },
  { id: "tester", label: "Signatures Tester", hint: "Simulation", run() {} },
];

test("command filter returns every item for an empty query", () => {
  assert.equal(filterCommands(items, "  ").length, 3);
});

test("command filter matches a signature name", () => {
  const matched = filterCommands(items, "brand kit");
  assert.deepEqual(
    matched.map((item) => item.id),
    ["sig-1"],
  );
});

test("command filter matches a hint and ignores case", () => {
  const matched = filterCommands(items, "SIMULATION");
  assert.deepEqual(
    matched.map((item) => item.id),
    ["tester"],
  );
});
