/** Pure helpers for the verify-bot scripts. No I/O here so they stay unit-testable. */

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LogEntry {
  receivedAt?: string;
  type?: string;
  text?: string;
  postbackData?: string;
  reply?: string;
  skipped?: string;
  error?: string;
  [key: string]: unknown;
}

export interface LogQuery {
  since: string;
  type: "message" | "postback";
  text?: string;
  postbackData?: string;
}

export function parseTunnelUrl(output: string): string | undefined {
  return output.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/)?.[0];
}

/** Center of a rich menu area, mapped from rich-menu pixels to screen pixels of the image view. */
export function richMenuTapPoint(
  area: Rect,
  menuSize: { width: number; height: number },
  view: Rect,
): { x: number; y: number } {
  const scaleX = view.width / menuSize.width;
  const scaleY = view.height / menuSize.height;
  return {
    x: Math.round(view.x + (area.x + area.width / 2) * scaleX),
    y: Math.round(view.y + (area.y + area.height / 2) * scaleY),
  };
}

function parseLine(line: string): LogEntry | undefined {
  try {
    return JSON.parse(line) as LogEntry;
  } catch {
    return undefined;
  }
}

/** First webhook log entry at or after `since` that matches the query. */
export function findLogEntry(lines: readonly string[], query: LogQuery): LogEntry | undefined {
  const since = Date.parse(query.since);
  return lines
    .map(parseLine)
    .find(
      (entry) =>
        entry !== undefined &&
        entry.receivedAt !== undefined &&
        Date.parse(entry.receivedAt) >= since &&
        entry.type === query.type &&
        (query.text === undefined || entry.text === query.text) &&
        (query.postbackData === undefined || entry.postbackData === query.postbackData),
    );
}

export function checkReply(entry: LogEntry, expected: RegExp): { ok: true } | { ok: false; reason: string } {
  if (entry.skipped) return { ok: false, reason: `event skipped (${entry.skipped})` };
  if (entry.error) return { ok: false, reason: `reply failed: ${entry.error}` };
  if (!entry.reply) return { ok: false, reason: "bot sent no reply" };
  if (!expected.test(entry.reply)) return { ok: false, reason: `reply "${entry.reply}" does not match ${expected}` };
  return { ok: true };
}

/** Lists fields whose current value differs from the generation-time profile. */
export function compareProfile(
  profile: Readonly<Record<string, string>>,
  current: Readonly<Record<string, string>>,
): string[] {
  return Object.keys(profile)
    .filter((key) => profile[key] !== current[key])
    .map((key) => `${key}: profile=${profile[key]} current=${current[key] ?? "(none)"}`);
}

/** PID listening on `port` in Windows `netstat -ano` output. */
export function parseListeningPid(netstat: string, port: number): number | undefined {
  const line = netstat
    .split(/\r?\n/)
    .find((row) => new RegExp(`:${port}\\s.*LISTENING\\s+\\d+`).test(row));
  const pid = line?.trim().split(/\s+/).at(-1);
  return pid ? Number(pid) : undefined;
}
