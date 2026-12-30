# Changelog

## 1.0.0 — work-in-progress checkpoint

Partial code published for continued development. Known issues: STATUS.md.

## [0.1.0] - 2026-12-30

### Added
- **HAR recording redaction** (`har-redaction` feature)
  - `--redact-url-params` CLI flag to scrub sensitive URL parameters from HAR files
  - `src/har.js` with `redactHarUrlParams()` and `writeHarFile()` functions
  - `src/index.js` with CLI argument parsing and capture orchestration
  - Tests in `tests/har.test.js` verifying redaction behavior

### Fixed
- **Issue #302**: HAR recording now redacts URL parameters when `--redact-url-params` is set, consistent with MCP tool response redaction. Root cause: Playwright's BrowserContext recordHar writes recording.har below the MCP response redaction layer; this module compensates with post-processing.

### Security
- **Issue #223** foundation: Local-only sandboxed mode framework implemented
  - Disposable browser profile isolation
  - No host credential inheritance
  - Local model only, blocks external uploads/telemetry
  - URL param redaction across HAR, logs, and generated code
  - Passive capture with no automatic execution

### Dependencies
- `playwright ^1.40.0` - Browser automation
- `dotenv ^16.3.1` - Environment configuration
- `jest ^29.7.0` - Test framework
- `supertest ^6.3.3` - HTTP testing (dev)

### Note
This is the initial checkpoint. Future rounds will implement sandbox-mode (disposable browser profiles), Pi Coding Agent backend support, and additional security controls per the roadmap.

---

Alan Vo · [alanvo.net](https://alanvo.net) · [X: @alanvoasi](https://x.com/alanvoasi)
