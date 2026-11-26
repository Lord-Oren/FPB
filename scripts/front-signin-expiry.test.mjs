// Pond Desk shows when the next sign-in is needed, and reminds the member during the last day.
// The date is the earlier of the verified Access expiry and Pond Desk's own session, both from the server,
// preserved for display. serverTime corrects only the countdown clock. No date is ever invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const app = readFileSync(new URL('../editor/v2/app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../editor/v2/index.html', import.meta.url), 'utf8');
const block = app.slice(app.indexOf('// expiry:start'), app.indexOf('// expiry:end'));
const context = { Date, Number, Math };
vm.createContext(context); vm.runInContext(block + '\nglobalThis.x={sessionEnd,sessionClockOffset,expiryNotice,whenText,DAY};', context);
const { sessionEnd, sessionClockOffset, expiryNotice, DAY } = context.x;
const at = iso => Date.parse(iso);
const HOUR = 3600000;

test('the earlier of the Access and Desk expiries is used', () => {
  const now = at('2026-11-26T12:00:00Z');
  assert.equal(sessionEnd({ signedInUntil: '2026-12-03T10:00:00.000Z', editorSessionUntil: '2026-12-03T12:00:00.000Z', serverTime: '2026-11-26T12:00:00.000Z' }, now), at('2026-12-03T10:00:00Z'));
  assert.equal(sessionEnd({ signedInUntil: '2026-12-03T14:00:00.000Z', editorSessionUntil: '2026-12-03T12:00:00.000Z', serverTime: '2026-11-26T12:00:00.000Z' }, now), at('2026-12-03T12:00:00Z'));
  assert.equal(sessionEnd({ signedInUntil: null, editorSessionUntil: '2026-11-26T20:00:00.000Z', serverTime: '2026-11-26T12:00:00.000Z' }, now), at('2026-11-26T20:00:00Z'), 'local: Desk session only');
});
test('clock skew corrects the countdown without moving the displayed server expiry', () => {
  const serverNow = at('2026-11-26T14:00:00Z');
  const expectedEnd = at('2026-12-03T14:00:00Z');
  const session = { signedInUntil: '2026-12-03T14:00:00.000Z', editorSessionUntil: '2026-12-03T16:00:00.000Z', serverTime: '2026-11-26T14:00:00.000Z' };
  for (const skew of [-2 * HOUR, 0, 5 * HOUR]) {
    const clientNow = serverNow + skew;
    const end = sessionEnd(session), correctedNow = clientNow + sessionClockOffset(session, clientNow);
    assert.equal(end, expectedEnd, 'keep the absolute server expiry');
    assert.equal(end - correctedNow, 7 * DAY, 'countdown is independent of the computer clock');
    assert.equal(expiryNotice(end, correctedNow).text, expiryNotice(expectedEnd, serverNow).text, 'display the same real date with or without clock skew');
    assert.equal(expiryNotice(end, correctedNow + 6 * DAY).kind, 'soon');
    assert.equal(expiryNotice(end, correctedNow + 7 * DAY).kind, 'ended');
  }
  assert.equal(sessionClockOffset({ serverTime: 'nonsense' }, serverNow), 0);
  assert.equal(sessionClockOffset({}, serverNow), 0);
});
test('a missing or unreadable expiry is never shown as a date', () => {
  const now = Date.now();
  for (const session of [{}, null, { signedInUntil: null, editorSessionUntil: null }, { signedInUntil: 'soon', editorSessionUntil: 42 }]) {
    assert.equal(sessionEnd(session, now), null);
    assert.equal(expiryNotice(sessionEnd(session, now), now), null);
  }
  assert.equal(expiryNotice(undefined, now), null); assert.equal(expiryNotice(NaN, now), null);
});
test('no reminder before the last day, a reminder during it, a clear message after the end', () => {
  const now = Date.now();
  const far = expiryNotice(now + 3 * DAY, now); assert.equal(far.kind, 'ok'); assert.match(far.text, /^Signed in until /);
  const soon = expiryNotice(now + 20 * HOUR, now); assert.equal(soon.kind, 'soon'); assert.match(soon.text, /^Your sign-in ends (today|tomorrow) at /); assert.match(soon.text, /new email code/);
  assert.equal(expiryNotice(now + DAY, now).kind, 'soon'); assert.equal(expiryNotice(now + DAY + 60000, now).kind, 'ok');
  const ended = expiryNotice(now - 1, now); assert.equal(ended.kind, 'ended'); assert.match(ended.text, /what you typed stays/);
  for (const notice of [far, soon, ended]) assert(!/\b(undefined|NaN|Invalid)\b/.test(notice.text), notice.text);
});
test('the reminder is wired to the page, Settings and reconnection, in English', () => {
  assert.match(html, /id="expiry-band"[^>]*hidden[^>]*role="status"|id="expiry-band" hidden role="status"/);
  assert.match(app, /state\.signinEnd = sessionEnd\(session\); state\.signinClockOffset = sessionClockOffset\(session, Date\.now\(\)\); \} \}/, 'set at start from GET /session');
  assert.match(app, /state\.token = session\.token; state\.signinEnd = sessionEnd\(session\); state\.signinClockOffset = sessionClockOffset\(session, Date\.now\(\)\); showExpiry\(\);/, 'renewed by Continue');
  assert.match(app, /\['signin', 'Your sign-in', 'When you need a new code'\]/);
  assert.match(app, /setInterval\(showExpiry, 60000\)/);
  assert(!/localStorage|sessionStorage/.test(block), 'kept in memory only');
});
