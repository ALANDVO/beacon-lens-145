/**
 * HAR recording module with URL parameter redaction.
 * 
 * When --redact-url-params is set, this module scrubs matching parameter
 * names from request URLs, queryString, and redirect Location headers
 * in the recorded HAR file, so that sensitive values don't persist in plaintext.
 * 
 * Root cause: Playwright's BrowserContext recordHar writes recording.har
 * below the MCP response redaction layer. This module compensates by
 * post-processing the HAR content after capture.
 */

const fs = require('fs');
const path = require('path');

/**
 * Redact specified URL parameter values from a HAR entry.
 * 
 * @param {Object} harObj - Parsed HAR object
 * @param {Array<string>} paramNames - Parameter names to redact
 * @returns {Object} - Modified HAR object with redacted values
 */
function redactHarUrlParams(harObj, paramNames) {
  if (!harObj.log || !harObj.log.entries) {
    return harObj;
  }

  const redacted = { ...harObj };
  const entries = redacted.log.entries.map(entry => {
    const redactedEntry = { ...entry };

    // Redact URL query parameters
    if (redactedEntry.request && redactedEntry.request.queryString) {
      redactedEntry.request.queryString = redactedEntry.request.queryString.map(qs => {
        if (paramNames.includes(qs.name)) {
          return { ...qs, value: '<redacted>' };
        }
        return qs;
      });
    }

    // Redact URL fragment parameters
    if (redactedEntry.request && redactedEntry.request.headers) {
      const locationHeader = redactedEntry.request.headers.find(
        h => h.name.toLowerCase() === 'location'
      );
      if (locationHeader && paramNames.some(name => locationHeader.value.includes(`/${name}=`))) {
        // Redact location header value
        paramNames.forEach(pname => {
          const regex = new RegExp(`[?&]${pname}=[^&]*`, 'g');
          if (regex.test(locationHeader.value)) {
            locationHeader.value = locationHeader.value.replace(regex, `${pname}=<redacted>`);
          }
        });
      }
    }

    // Redact post-data if present
    if (redactedEntry.postData && redactedEntry.postData.params) {
      redactedEntry.postData.params = redactedEntry.postData.params.map(param => {
        if (paramNames.includes(param.name)) {
          return { ...param, value: '<redacted>' };
        }
        return param;
      });
    }

    return redactedEntry;
  });

  redacted.log.entries = entries;
  return redacted;
}

/**
 * Write HAR file with optional parameter redaction.
 * 
 * @param {Object} harObj - Parsed HAR object
 * @param {string} filePath - Output file path
 * @param {Array<string>} [paramNames] - Parameter names to redact (from --redact-url-params)
 * @returns {void}
 */
function writeHarFile(harObj, filePath, paramNames) {
  const redacted = paramNames && paramNames.length > 0
    ? redactHarUrlParams(harObj, paramNames)
    : harObj;

  const harContent = JSON.stringify(redacted, null, 2);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, harContent);
}

module.exports = {
  writeHarFile,
  redactHarUrlParams,
};
