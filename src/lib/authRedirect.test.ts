import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAppRedirectUrl, parseAuthCallback } from './authRedirect';

test('buildAppRedirectUrl normalizes trailing slashes', () => {
  assert.equal(buildAppRedirectUrl('http://localhost:3000'), 'http://localhost:3000/');
  assert.equal(buildAppRedirectUrl('http://localhost:3000/'), 'http://localhost:3000/');
  assert.equal(
    buildAppRedirectUrl('https://ais-dev-example.asia-southeast1.run.app///'),
    'https://ais-dev-example.asia-southeast1.run.app/'
  );
});

test('parseAuthCallback parses implicit signup hash tokens cleanly', () => {
  const hash = '#access_token=abc.def.ghi&expires_in=3600&refresh_token=xyz123&token_type=bearer&type=signup';
  const parsed = parseAuthCallback('', hash);
  assert.equal(parsed.hasError, false);
  assert.equal(parsed.hasTokens, true);
  assert.equal(parsed.hasCode, false);
  assert.equal(parsed.type, 'signup');
  assert.equal(parsed.shouldCleanUrl, true);
});

test('parseAuthCallback parses recovery hash tokens', () => {
  const hash = '#access_token=tok&refresh_token=ref&type=recovery';
  const parsed = parseAuthCallback('', hash);
  assert.equal(parsed.hasTokens, true);
  assert.equal(parsed.type, 'recovery');
  assert.equal(parsed.shouldCleanUrl, true);
});

test('parseAuthCallback parses PKCE query code', () => {
  const parsed = parseAuthCallback('?code=pkce-auth-code-123', '');
  assert.equal(parsed.hasError, false);
  assert.equal(parsed.hasTokens, false);
  assert.equal(parsed.hasCode, true);
  assert.equal(parsed.shouldCleanUrl, true);
});

test('parseAuthCallback decodes OAuth and email verification errors', () => {
  const parsed = parseAuthCallback(
    '?error=access_denied&error_description=Email+link+is+invalid+or+has+expired',
    ''
  );
  assert.equal(parsed.hasError, true);
  assert.equal(parsed.errorMessage, 'Email link is invalid or has expired');
  assert.equal(parsed.shouldCleanUrl, true);
});

test('parseAuthCallback returns clean state on normal page load', () => {
  const parsed = parseAuthCallback('', '');
  assert.equal(parsed.hasError, false);
  assert.equal(parsed.hasTokens, false);
  assert.equal(parsed.hasCode, false);
  assert.equal(parsed.shouldCleanUrl, false);
});
