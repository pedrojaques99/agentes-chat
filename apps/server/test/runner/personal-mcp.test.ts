import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { lentHandles, PERSONAL_MCP_FILE, withLentMcp } from "../../runner/personal-mcp";

let home: string;
beforeEach(() => {
  home = mkdtempSync(path.join(os.tmpdir(), "personal-mcp-"));
});
afterEach(() => rmSync(home, { recursive: true, force: true }));

const lend = (body: string) => writeFileSync(path.join(home, PERSONAL_MCP_FILE), body);
const work = { personalMcp: false, permissions: { mode: "work" } };

describe("the owner's own MCP servers, lent from this computer's file", () => {
  test("no file, a broken one or no list lends nothing", () => {
    expect(lentHandles(home).size).toBe(0);
    lend("{not json");
    expect(lentHandles(home).size).toBe(0);
    lend(JSON.stringify({ agents: "martin" }));
    expect(lentHandles(home).size).toBe(0);
  });

  test("a listed agent gets them, by handle with or without @, any case", () => {
    lend(JSON.stringify({ agents: ["@Martin", "roger", 7, ""] }));
    expect([...lentHandles(home)]).toEqual(["martin", "roger"]);
    expect(withLentMcp(work, { handle: "martin" }, false, home).personalMcp).toBe(true);
    expect(withLentMcp(work, { handle: "@roger" }, false, home).personalMcp).toBe(true);
    expect(withLentMcp(work, { handle: "demoro" }, false, home).personalMcp).toBe(false);
  });

  test("never in a chat turn nor for an agent's own OS user", () => {
    lend(JSON.stringify({ agents: ["martin"] }));
    const chat = { personalMcp: false, permissions: { mode: "chat" } };
    expect(withLentMcp(chat, { handle: "martin" }, false, home)).toBe(chat);
    expect(withLentMcp(work, { handle: "martin" }, true, home)).toBe(work);
  });
});
