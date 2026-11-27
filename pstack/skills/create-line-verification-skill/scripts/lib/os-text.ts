/**
 * OS-specific prose for the generated skill. The generator knows every supported OS; the output names one.
 * win32 was verified in Phase 4-5. darwin is UNVERIFIED until a macOS run (Phase 9).
 */
export type Platform = "win32" | "darwin";

export interface OsText {
  osShort: string;
  shellShort: string;
  shellNote: string;
  dns: string;
  processControl: string;
  killMethod: string;
  neverKill: string;
}

export const OS_TEXT: Record<Platform, OsText> = {
  win32: {
    osShort: "Windows",
    shellShort: "Git Bash",
    shellNote: "Args starting with `/` get path-converted; scripts call Windows tools from Node to avoid it",
    dns: "Windows caches NXDOMAIN for a just-created tunnel host, so `fetch` to the tunnel fails for minutes. Scripts resolve the tunnel host via 1.1.1.1 (`httpsStatusViaPublicDns`)",
    processControl: "`netstat -ano`, `wmic ... ParentProcessId`, `taskkill /PID <pid> /T /F`",
    killMethod: "process trees, `taskkill /T /F`",
    neverKill: "`node.exe` or `cloudflared.exe`",
  },
  darwin: {
    osShort: "macOS",
    shellShort: "the terminal (zsh)",
    shellNote: "UNVERIFIED: the macOS branch was written in Phase 5.2 without a macOS run",
    dns: "Scripts resolve the tunnel host via 1.1.1.1 (`httpsStatusViaPublicDns`), carried over from Windows where the OS cached NXDOMAIN for new tunnel hosts",
    processControl: "`lsof -nP -iTCP:<port> -sTCP:LISTEN -t`, `ps -o ppid= -p <pid>`, SIGTERM to the process group `-pid` (UNVERIFIED)",
    killMethod: "process groups, SIGTERM to `-pid`",
    neverKill: "`node` or `cloudflared`",
  },
};
