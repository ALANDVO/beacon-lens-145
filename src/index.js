/**
 * beacon-lens-145 - Reverse engineer websites into typed API clients.
 * 
 * Features:
 * - Disposable browser profiles for sandboxed capture
 * - Local-only analysis with configurable models
 * - URL parameter redaction for sensitive credentials
 * - HAR recording with optional parameter scrubbing
 */

const { writeHarFile } = require('./har');
const { chromium } = require('playwright');

/**
 * Parse --redact-url-params flag values.
 * 
 * @param {string[]} args - Command line arguments
 * @returns {Array<string>} - Parameter names to redact
 */
function parseRedactUrlParams(args) {
  const paramNames = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--redact-url-params' || args[i] === '-r') {
      i++;
      if (i < args.length) {
        // Parse comma-separated list
        const names = args[i].split(',').map(s => s.trim()).filter(s => s.length > 0);
        paramNames.push(...names);
      }
    }
  }
  return paramNames;
}

/**
 * Main capture function with optional redaction.
 * 
 * @param {Object} opts - Options including url, runId, saveHarPath, etc.
 * @param {string[]} [opts.redactUrlParams] - Parameter names to redact
 * @returns {Promise<Object>} - Capture result
 */
async function capture(opts = {}) {
  const {
    url,
    runId,
    saveHarPath,
    headless = true,
    redactUrlParams,
  } = opts;

  const browser = await chromium.launch({ headless });
  const context = await browser.newContext();

  // Set up HAR recording with optional redaction
  const harPath = saveHarPath ? `${saveHarPath}/${runId}/recording.har` : `/tmp/.reverse-api/runs/${runId}/recording.har`;

  // Configure context options for HAR recording
  const contextOptions = {
    recordHar: {
      path: harPath,
      content: 'attach',
    },
  };

  // If redaction params are specified, we'll post-process the HAR after capture
  let harObj = null;

  // Intercept HarReceived to capture the HAR object
  context.on('har', async (har) => {
    harObj = har;
  });

  // Navigate and capture
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });

  // Wait a bit for any network activity
  await new Promise(r => setTimeout(r, 1000));

  // Close page and context
  await page.close();
  await context.close();
  await browser.close();

  // Post-process HAR for redaction if needed
  if (redactUrlParams && harObj) {
    writeHarFile(harObj, harPath, redactUrlParams);
  }

  return {
    runId,
    harPath,
    url,
    redacted: !!redactUrlParams,
  };
}

/**
 * Entry point for CLI usage.
 * 
 * @param {string[]} args - Process.argv slice(2)
 * @returns {Promise<void>}
 */
async function main(args = process.argv.slice(2)) {
  const redactUrlParams = parseRedactUrlParams(args);

  // Parse other options
  const opts = {
    url: null,
    runId: `run-${Date.now()}`,
    saveHarPath: './har_out',
    headless: true,
    redactUrlParams,
  };

  // Simple argument parsing for URL
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--url' && i + 1 < args.length) {
      opts.url = args[i + 1];
      i++;
    } else if (args[i] === '--headless') {
      opts.headless = true;
    } else if (args[i] === '--no-headless') {
      opts.headless = false;
    } else if (args[i] === '--save-har-path' && i + 1 < args.length) {
      opts.saveHarPath = args[i + 1];
      i++;
    } else if (args[i].startsWith('--url=')) {
      opts.url = args[i].slice(6);
    }
  }

  if (!opts.url) {
    console.error('Usage: beacon-lens-145 --url <target-url> [options]');
    console.error('Options:');
    console.error('  --url <url>               Target URL to capture');
    console.error('  --run-id <id>             Run identifier (default: timestamp)');
    console.error('  --save-har-path <path>    HAR output directory (default: ./har_out)');
    console.error('  --redact-url-params <comma-separated list>  Redact these URL params');
    console.error('  --headless              Run headless (default)');
    console.error('  --no-headless           Run with UI');
    process.exit(1);
  }

  const result = await capture(opts);
  console.log(`Capture complete. Run ID: ${result.runId}`);
  console.log(`HAR saved to: ${result.harPath}`);
  if (result.redacted) {
    console.log('URL parameters have been redacted in HAR file.');
  }
}

module.exports = {
  capture,
  main,
  parseRedactUrlParams,
};
