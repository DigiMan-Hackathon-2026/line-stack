/** Minimal `--key value` / `--flag` parser for the helper scripts. */
export function parseArgs(argv: readonly string[]): Record<string, string | true> {
  const result: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]!;
    if (!token.startsWith("--")) continue;
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith("--")) {
      result[token.slice(2)] = next;
      i++;
    } else {
      result[token.slice(2)] = true;
    }
  }
  return result;
}

export function fail(message: string): never {
  console.error(message);
  process.exit(1);
}
