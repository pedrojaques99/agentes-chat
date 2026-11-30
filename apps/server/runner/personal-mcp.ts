/**
 * The agents this computer's owner lends their own MCP servers and settings to (`~/.claude.json`: stdio servers and
 * localhost ones such as a desktop app's), named in a file only they can write: `<runner home>/personal-mcp.json`,
 * `{ "agents": ["handle", …] }`. What is theirs on this computer is theirs to lend, so the list lives here rather than
 * in the workspace. Read on every turn: an edit counts from the next one. A missing or broken file lends nothing.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { runnerHome } from "./config";

export const PERSONAL_MCP_FILE = "personal-mcp.json";

const bare = (handle: string) => handle.trim().replace(/^@/, "").toLowerCase();

export function lentHandles(home = runnerHome()): Set<string> {
  try {
    const raw = JSON.parse(readFileSync(path.join(home, PERSONAL_MCP_FILE), "utf8")) as { agents?: unknown };
    const list = Array.isArray(raw.agents) ? raw.agents : [];
    return new Set(list.filter((h): h is string => typeof h === "string" && h.trim() !== "").map(bare));
  } catch {
    return new Set();
  }
}

/**
 * `req` with `personalMcp` on where the owner lent their servers to this agent. Never in a chat turn (the server
 * sends it off there too) nor for an agent's own OS user in system mode, which never reads the owner's settings.
 */
export function withLentMcp<T extends { personalMcp?: boolean; permissions?: { mode?: string } }>(
  req: T,
  agent: { handle: string },
  delegated: boolean,
  home = runnerHome(),
): T {
  if (req.personalMcp === true || delegated || req.permissions?.mode === "chat") return req;
  return lentHandles(home).has(bare(agent.handle)) ? { ...req, personalMcp: true } : req;
}
