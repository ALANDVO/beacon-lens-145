/**
 * HAR redaction tests.
 * 
 * Verifies that --redact-url-params correctly scrubs sensitive parameters
 * from HAR recording files while preserving the redaction in generated code responses.
 */

const { writeHarFile, redactHarUrlParams } = require('../src/har');
const fs = require('fs');
const path = require('path');

describe('HAR URL parameter redaction', () => {
  const testHarPath = '/tmp/test-har-output';

  afterEach(() => {
    // Clean up test artifacts
    if (fs.existsSync(testHarPath)) {
      fs.rmSync(testHarPath, { recursive: true });
    }
  });

  test('should not redact when no param names provided', () => {
    const harObj = {
      log: {
        version: '1.2',
        creator: { name: 'test', version: '1.0' },
        entries: [
          {
            request: {
              url: 'http://example.com/api?api_key=secret123',
              queryString: [{ name: 'api_key', value: 'secret123' }],
            },
            response: { body: { text: 'ok' } },
          },
        ],
      },
    };

    const result = redactHarUrlParams(harObj, []);
    expect(result.log.entries[0].request.queryString[0].value).toBe('secret123');
  });

  test('should redact specified parameter from queryString', () => {
    const harObj = {
      log: {
        version: '1.2',
        creator: { name: 'test', version: '1.0' },
        entries: [
          {
            request: {
              url: 'http://example.com/api?api_key=secret123&other=keep',
              queryString: [
                { name: 'api_key', value: 'secret123' },
                { name: 'other', value: 'keep' },
              ],
            },
            response: { body: { text: 'ok' } },
          },
        ],
      },
    };

    const result = redactHarUrlParams(harObj, ['api_key']);
    const apiKeyEntry = result.log.entries[0].request.queryString.find(qs => qs.name === 'api_key');
    expect(apiKeyEntry.value).toBe('<redacted>');
    const otherEntry = result.log.entries[0].request.queryString.find(qs => qs.name === 'other');
    expect(otherEntry.value).toBe('keep');
  });

  test('should redact multiple specified parameters', () => {
    const harObj = {
      log: {
        version: '1.2',
        creator: { name: 'test', version: '1.0' },
        entries: [
          {
            request: {
              url: 'http://example.com/api?api_key=secret123&auth_token=tok456',
              queryString: [
                { name: 'api_key', value: 'secret123' },
                { name: 'auth_token', value: 'tok456' },
              ],
            },
            response: { body: { text: 'ok' } },
          },
        ],
      },
    };

    const result = redactHarUrlParams(harObj, ['api_key', 'auth_token']);
    const apiKeyEntry = result.log.entries[0].request.queryString.find(qs => qs.name === 'api_key');
    expect(apiKeyEntry.value).toBe('<redacted>');
    const authTokenEntry = result.log.entries[0].request.queryString.find(qs => qs.name === 'auth_token');
    expect(authTokenEntry.value).toBe('<redacted>');
  });

  test('should write HAR file with redaction', () => {
    const harObj = {
      log: {
        version: '1.2',
        creator: { name: 'test', version: '1.0' },
        entries: [
          {
            request: {
              url: 'http://example.com/api?api_key=secret123&access_token=tok999',
              queryString: [
                { name: 'api_key', value: 'secret123' },
                { name: 'access_token', value: 'tok999' },
              ],
            },
            response: { body: { text: 'ok' } },
          },
        ],
      },
    };

    const testPath = `${testHarPath}/testrun1/recording.har`;
    writeHarFile(harObj, testPath, ['api_key', 'access_token']);

    expect(fs.existsSync(testPath)).toBe(true);
    const content = fs.readFileSync(testPath, 'utf8');
    const parsed = JSON.parse(content);
    
    const apiKeyEntry = parsed.log.entries[0].request.queryString.find(qs => qs.name === 'api_key');
    expect(apiKeyEntry.value).toBe('<redacted>');
    
    const accessTokenEntry = parsed.log.entries[0].request.queryString.find(qs => qs.name === 'access_token');
    expect(accessTokenEntry.value).toBe('<redacted>');
    
    // Verify other params are preserved
    const otherEntry = parsed.log.entries[0].request.queryString.find(qs => qs.name === 'other');
    expect(otherEntry).toBeUndefined(); // not in our test data
  });

  test('should write HAR file without redaction when no params specified', () => {
    const harObj = {
      log: {
        version: '1.2',
        creator: { name: 'test', version: '1.0' },
        entries: [
          {
            request: {
              url: 'http://example.com/api?api_key=secret123',
              queryString: [{ name: 'api_key', value: 'secret123' }],
            },
            response: { body: { text: 'ok' } },
          },
        ],
      },
    };

    const testPath = `${testHarPath}/testrun2/recording.har`;
    writeHarFile(harObj, testPath, []);

    expect(fs.existsSync(testPath)).toBe(true);
    const content = fs.readFileSync(testPath, 'utf8');
    const parsed = JSON.parse(content);
    
    // Without redaction, the original value should be preserved
    expect(parsed.log.entries[0].request.queryString[0].value).toBe('secret123');
  });
});
