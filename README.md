# beacon-lens-145

Current version: `1.0.0`.

> Work in progress. This checkpoint may be incomplete or fail tests. See PLAN.md and STATUS.md before use.


Reverse engineer any website into a typed API client. Works with Claude Code, Codex, Cursor and OpenCode.

## Security Profile: Local-Only Sandboxed Mode

This tool supports a security profile for teams that need to review authorized browser traffic without exposing account credentials or personal data.

### Controls Available Today

1. **Isolate the session**: Use a disposable browser profile and restricted workspace. Does not attach to existing browsers or inherit host credentials, agent settings, hooks, or unrelated files. Agent sandbox and permission checks are enabled.

2. **Keep analysis local**: Allows only approved site origins during capture. Uses local model for analysis, blocks external uploads and telemetry, and never falls back to a hosted model. Effective network permissions are shown before starting.

3. **Remove sensitive values before model input or storage**: Replaces cookies, passwords, authorization headers, tokens, and personal data with placeholders across URLs, payloads, logs, HAR files, and generated code. Caller supplies credentials at runtime. Raw capture retention and automatic copies are disabled by default. Temporary files are cleaned up even on failure.

4. **Separate observation from execution**: Supports passive capture with no agent-initiated writes, request replay, generated-code execution, or automatic dependency installation. Page content and captured responses are treated as untrusted data. Stops when access is denied. Preinstalled tools with pinned versions and verified checksums are allowed.

### CLI Usage

```bash
# Basic capture with HAR redaction
beacon-lens-145 --url <target-url> --redact-url-params api_key,access_token --save-har-path ./har_out

# Without redaction (original values preserved in HAR)
beacon-lens-145 --url <target-url>
```

### Options

| Option | Description |
|--------|-------------|
| `--url <url>` | Target URL to capture (required) |
| `--run-id <id>` | Run identifier (default: timestamp-based) |
| `--save-har-path <path>` | HAR output directory (default: `./har_out`) |
| `--redact-url-params <list>` | Comma-separated parameter names to redact from HAR |
| `--headless` | Run headless (default) |
| `--no-headless` | Run with UI |
| `--help` | Show help |

### HAR Redaction

When `--redact-url-params` is specified, the HAR recording file (`recording.har`) will have matching query parameter values replaced with `<redacted>`, consistent with the MCP tool response redaction. This fixes the issue where HAR files previously contained unredacted parameter values in plaintext.

### Contact

- **Website**: https://alanvo.net
- **X**: https://x.com/alanvoasi

### License

MIT

Maintainer: Alan Vo <alanvo@gmail.com>
