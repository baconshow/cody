// Tests for the mascot's voice conversation (web/js/voice.js and its mood in cycle.js): holding listens, releasing
// sends and thinks, the reply is spoken and shown in the caption; a short tap does not listen; a closed channel
// warns; the voice drives the face; a restarted voice session is heard from its first reply; the mascot
// announces timers and heads-up on its own. Plus the wake word, in English and in Portuguese.
// Run with: node --test "tests/js/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createVoice, VOICE, joinTranscript, isTalkKey } from '../../web/js/voice.js';
import { findCommand, createWakeWord, WAKE } from '../../web/js/wake-word.js';
import { createCycle } from '../../web/js/cycle.js';
import { setLanguage, locale } from '../../web/js/i18n.js';

// the tests run in English, whatever the machine's language is
setLanguage('en', { save: false });

const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

function scenario({ failWithStatus = null, speaker = null, keys = false } = {}) {
  const st = { states: [], captions: [], sent: [], spoken: [], replies: [], recognition: null, pictures: [] };
  class Recognizer {
    constructor() { st.recognition = this; }
    start() { this.on = true; }
    stop() { this.onend?.(); }
  }
  class Utterance { constructor(text) { this.text = text; } }
  const win = {
    SpeechRecognition: Recognizer, SpeechSynthesisUtterance: Utterance, navigator: {},
    speechSynthesis: { getVoices: () => [{ lang: 'en-US' }], cancel() {}, speak: (u) => { st.spoken.push(u); } },
  };
  if (keys) {                                              // a window that can be sent key events
    const bus = new EventTarget();
    win.addEventListener = bus.addEventListener.bind(bus);
    win.dispatchEvent = bus.dispatchEvent.bind(bus);
  }
  const api = {
    voice: async (text) => {
      if (failWithStatus) throw Object.assign(new Error('closed'), { status: failWithStatus });
      st.sent.push(text);
      return st.quick ? { request_id: '', quick: st.quick } : { request_id: '1' };
    },
    voiceReplies: async (after) => ({ channel: true, session: st.session, replies: st.replies.filter((r) => r.seq > after) }),
    settings: async () => ({ voice_provider: 'device' }),   // these tests listen to the device's voice (the fake speechSynthesis)
    picture: async (file) => {
      if (st.pictureFails) throw Object.assign(new Error('the voice channel is not open'), { status: st.pictureFails });
      st.pictures.push(file);
      return { request_id: '9', file: 'x.jpg' };
    },
  };
  const target = new EventTarget();
  st.attachments = [];
  st.sides = [];
  const voice = createVoice({
    api, win, ...(speaker ? { speaker } : {}), target, t: (key, v) => (v?.text ? `${key}:${v.text}` : key),
    onState: (m) => st.states.push(m), onCaption: (text) => st.captions.push(text), onAttachment: (x) => st.attachments.push(x), onSide: (x) => st.sides.push(x),
    onImage: (id) => st.images.push(id),
    onAwake: (on) => st.awake.push(on), followUp: () => st.followUp !== false,
  });
  st.images = [];
  st.awake = [];
  return { st, voice, target, win };
}

test('holding listens, releasing sends, the reply is spoken and the face comes back', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { st, voice, target } = scenario();
  voice.start();
  await flush();
  target.dispatchEvent(new Event('pointerdown'));
  t.mock.timers.tick(VOICE.hold + 1);
  assert.equal(st.states.at(-1), 'listening');
  st.recognition.onresult({ results: [[{ transcript: 'what time' }], [{ transcript: 'is it?' }]] });
  target.dispatchEvent(new Event('pointerup'));
  await flush();
  assert.deepEqual(st.sent, ['what time is it?']);
  assert.equal(st.states.at(-1), 'thinking');
  st.replies = [{ seq: 1, request_id: '1', text: 'Three o\'clock.' }];
  t.mock.timers.tick(VOICE.fast + 1);
  await flush();
  assert.equal(st.spoken.at(-1).text, 'Three o\'clock.');
  assert.equal(st.spoken.at(-1).lang, 'en-US');
  assert.equal(st.spoken.at(-1).lang, locale());
  assert.equal(st.states.at(-1), 'talking');
  assert.equal(st.captions.at(-1), 'Three o\'clock.');
  st.spoken.at(-1).onend();
  await flush();
  assert.equal(st.states.at(-1), null);
  voice.stop();
});

test('in the little window the reply is spoken from the big page (the one that was tapped), not from the frame', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const spoken = [];
  class Utterance { constructor(text) { this.text = text; } }
  const speaker = { SpeechSynthesisUtterance: Utterance,
    speechSynthesis: { getVoices: () => [{ lang: 'en-US' }], cancel() {}, speak: (u) => { spoken.push(u); } } };
  const { st, voice } = scenario({ speaker });
  voice.start();
  await flush();
  st.replies = [{ seq: 1, request_id: '1', text: 'Here.' }];
  t.mock.timers.tick(VOICE.slow + 1);
  await flush();
  assert.deepEqual(spoken.map((u) => u.text), ['Here.']);
  assert.deepEqual(st.spoken, [], 'nothing through the frame\'s own voice');
  voice.stop();
});

test('a short tap does not open the microphone (it is a pat, not a conversation)', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { st, target } = scenario();
  target.dispatchEvent(new Event('pointerdown'));
  t.mock.timers.tick(VOICE.hold - 100);
  target.dispatchEvent(new Event('pointerup'));
  t.mock.timers.tick(VOICE.hold);
  assert.equal(st.recognition, null);
  assert.deepEqual(st.states, []);
});

test('closed channel: asks to start the voice session on the computer', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { st, target } = scenario({ failWithStatus: 503 });
  target.dispatchEvent(new Event('pointerdown'));
  t.mock.timers.tick(VOICE.hold + 1);
  st.recognition.onresult({ results: [[{ transcript: 'hi' }]] });
  target.dispatchEvent(new Event('pointerup'));
  await flush();
  assert.equal(st.captions.at(-1), 'mascot.voice.noChannel');
  assert.equal(st.states.at(-1), null);
});

test('back from the little window, what was said there is not said again here', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { st, voice } = scenario();
  voice.start();
  await flush();                                            // the first look marks the place
  voice.stop();                                             // the little window opened and took over
  st.replies = [{ seq: 1, request_id: '1', text: 'said in the little window' }, { seq: 2, request_id: '2', text: 'that too' }];
  voice.start({ fresh: true });
  await flush();
  t.mock.timers.tick(VOICE.slow + 1);
  await flush();
  assert.deepEqual(st.spoken, [], 'nothing repeated when the tab takes over');
  st.replies.push({ seq: 3, request_id: '3', text: 'new, here' });
  t.mock.timers.tick(VOICE.slow + 1);
  await flush();
  assert.deepEqual(st.spoken.map((u) => u.text), ['new, here'], 'what comes after is spoken as always');
  voice.stop();
});

test('hidden and back (not the little window), a reply that came meanwhile is still spoken', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { st, voice } = scenario();
  voice.start();
  await flush();
  voice.stop();
  st.replies = [{ seq: 1, request_id: '1', text: 'the answer you asked for' }];
  voice.start();
  await flush();
  assert.deepEqual(st.spoken.map((u) => u.text), ['the answer you asked for']);
  voice.stop();
});

test('the first poll does not speak old replies', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { st, voice } = scenario();
  st.replies = [{ seq: 4, request_id: '3', text: 'an earlier reply' }];
  voice.start();
  await flush();
  assert.deepEqual(st.spoken, []);
  voice.stop();
});

test('the voice drives the face above a pat and the activity', () => {
  const cycle = createCycle();
  cycle.touched(0);
  assert.equal(cycle.mood(0.1), 'happy');
  cycle.setVoice('listening');
  assert.equal(cycle.mood(0.2), 'listening');
  cycle.setVoice(null);
  assert.equal(cycle.mood(0.3), 'happy');
});

test('Chrome on Android repeats the sentence on every piece: the text comes out once', () => {
  const r = (...pieces) => pieces.map((transcript) => [{ transcript }]);
  // what a phone sent for "send a message", spoken once
  const android = r('send', 'send a', 'send a message', 'send a message', 'Send a message');
  assert.equal(joinTranscript(android), 'Send a message');
  // two sentences with a pause: the second also arrives in pieces
  const two = r('open the page', 'open the page', 'and', 'and show', 'and show the logs');
  assert.equal(joinTranscript(two), 'open the page and show the logs');
  // on a computer (without the repetition), each result is a new piece
  assert.equal(joinTranscript(r('how many', 'tests are there')), 'how many tests are there');
  assert.equal(joinTranscript(r('', '  ')), '');
});

test('the wake word in English: "Cody" or "Claude"; the command is what follows', () => {
  assert.deepEqual(findCommand('cody, run the tests'), { woke: true, command: 'run the tests' });
  assert.deepEqual(findCommand('hey Claude open the page'), { woke: true, command: 'open the page' });
  assert.deepEqual(findCommand('Cloud what is the weather like?'), { woke: true, command: 'what is the weather like?' });
  assert.deepEqual(findCommand('Cody'), { woke: true, command: '' });
  assert.deepEqual(findCommand('I will send a message'), { woke: false, command: '' });
  assert.equal(findCommand('co dy').woke, false);
  assert.equal(findCommand('cláudio, roda os testes').woke, false, 'the Portuguese spelling only counts in Portuguese');
});

test('the wake word in Portuguese: "Cody" (or "códi") or "Claude"', () => {
  setLanguage('pt-BR', { save: false });
  try {
    assert.deepEqual(findCommand('Cody, roda os testes'), { woke: true, command: 'roda os testes' });
    assert.deepEqual(findCommand('ô Claude abre a página'), { woke: true, command: 'abre a página' });
    assert.deepEqual(findCommand('Cláudio qual a previsão do tempo?'), { woke: true, command: 'qual a previsão do tempo?' });
    assert.deepEqual(findCommand('códi'), { woke: true, command: '' });
    assert.deepEqual(findCommand('vou mandar uma mensagem'), { woke: false, command: '' });
    assert.equal(findCommand('co di').woke, false);
    assert.equal(locale(), 'pt-BR');
  } finally {
    setLanguage('en', { save: false });
  }
});

test('the space bar is the key to hold and talk, except while typing or with a modifier', () => {
  const body = { tagName: 'BODY' };
  assert.equal(isTalkKey({ code: 'Space', target: body }), true);
  assert.equal(isTalkKey({ code: 'Space', target: body, repeat: true }), false, 'the auto-repeat of a held key');
  assert.equal(isTalkKey({ code: 'Space', target: { tagName: 'INPUT' } }), false, 'typing in a field');
  assert.equal(isTalkKey({ code: 'Space', target: { tagName: 'BUTTON' } }), false, 'a button in focus: space presses it');
  assert.equal(isTalkKey({ code: 'Space', target: body, ctrlKey: true }), false);
  assert.equal(isTalkKey({ code: 'KeyA', target: body }), false, 'no other key is looked at');
  assert.equal(isTalkKey(null), false);
});

test('holding the space bar opens the microphone like holding the face, and letting go sends', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { st, win } = scenario({ keys: true });
  win.dispatchEvent(Object.assign(new Event('keydown'), { code: 'Space' }));
  t.mock.timers.tick(VOICE.hold + 1);
  assert.ok(st.recognition?.on, 'the microphone opened');
  st.recognition.onresult({ results: [[{ transcript: 'run the tests' }]] });
  win.dispatchEvent(Object.assign(new Event('keyup'), { code: 'Space' }));
  await flush();
  assert.deepEqual(st.sent, ['run the tests']);
});

test('recognition writes "Cody" as "code": alone it wakes; at the start of a sentence, only in Portuguese', () => {
  assert.deepEqual(findCommand('code'), { woke: true, command: '' });
  assert.deepEqual(findCommand('Code, code, code.'), { woke: true, command: '' });
  assert.equal(findCommand('code review is ready').woke, false, 'an everyday English sentence');
  assert.equal(findCommand('the code is cold').woke, false);
  setLanguage('pt-BR', { save: false });
  try {
    assert.deepEqual(findCommand('code'), { woke: true, command: '' });
    assert.deepEqual(findCommand('Code abre a página'), { woke: true, command: 'abre a página' });
    assert.deepEqual(findCommand('cold, roda os testes'), { woke: true, command: 'roda os testes' });
    assert.equal(findCommand('abre o code review').woke, false, 'only at the start');
    assert.equal(findCommand('código pronto').woke, false);
  } finally {
    setLanguage('en', { save: false });
  }
});

test('a breath in the middle of a sentence does not split it into two commands', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const sessions = [];
  class Recognizer { constructor() { sessions.push(this); } start() {} stop() { this.onend?.(); } abort() {} }
  const commands = [];
  const wake = createWakeWord({ Recognizer, onWake: () => {}, onPartial: () => {}, onCommand: (c) => commands.push(c), onGiveUp: () => {} });
  wake.start();
  const piece = (texts, final) => sessions.at(-1).onresult({ results: texts.map((x, i) => Object.assign([{ transcript: x }], { isFinal: i < texts.length - 1 || final })) });
  piece(['cody open the'], true);                          // recognition calls this final at the breath
  t.mock.timers.tick(WAKE.settle - 200);
  piece(['cody open the', 'claude'], false);               // and the sentence goes on
  t.mock.timers.tick(WAKE.settle + 200);
  assert.deepEqual(commands, [], 'still talking: nothing sent');
  piece(['cody open the', 'claude desktop'], true);
  t.mock.timers.tick(WAKE.settle + 1);
  assert.deepEqual(commands, ['open the claude desktop']);
  wake.stop();
});

test('said only "Cody": it wakes, and the next sentence (even after recognition restarts) is the command', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const sessions = [];
  class Recognizer { constructor() { sessions.push(this); } start() {} stop() { this.onend?.(); } abort() {} }
  const st = { woke: 0, commands: [], gaveUp: 0 };
  const wake = createWakeWord({
    Recognizer, onWake: () => st.woke++, onPartial: () => {}, onCommand: (c) => st.commands.push(c), onGiveUp: () => st.gaveUp++,
  });
  wake.start();
  assert.equal(sessions.at(-1).lang, 'en-US');
  const say = (texts, final = true) => sessions.at(-1).onresult({ results: texts.map((x, i) => Object.assign([{ transcript: x }], { isFinal: final && i === texts.length - 1 })) });
  say(['cody']);
  assert.equal(st.woke, 1);
  assert.deepEqual(st.commands, []);
  sessions.at(-1).onend();                                // the silence ended the session; it starts again
  t.mock.timers.tick(400);
  say(['what', 'what is the weather like']);
  assert.deepEqual(st.commands, [], 'a final piece is not sent at once: the sentence may go on');
  t.mock.timers.tick(WAKE.settle + 1);
  assert.deepEqual(st.commands, ['what is the weather like']);
  say(['cody']);
  t.mock.timers.tick(9000);
  assert.equal(st.gaveUp, 1, 'woke up and nobody spoke: gives up');
  wake.stop();
});

test('a link Claude asked to show goes to the box at the bottom, not to the speech', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { st, voice } = scenario();
  voice.start();
  await flush();
  st.replies = [{ seq: 1, request_id: '1', text: 'I sent you the link.', show: 'https://example.test/x' }];
  t.mock.timers.tick(VOICE.slow + 1);
  await flush();
  assert.equal(st.spoken.at(-1).text, 'I sent you the link.');
  assert.equal(st.attachments.at(-1), 'https://example.test/x');
  voice.stop();
});

test('a screenshot Claude took on request goes to the phone with the reply', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { st, voice } = scenario();
  voice.start();
  await flush();
  st.replies = [{ seq: 1, request_id: '1', text: 'The screenshot is on your phone, tap share.', image: 'abc123' }];
  t.mock.timers.tick(VOICE.slow + 1);
  await flush();
  assert.equal(st.spoken.at(-1).text, 'The screenshot is on your phone, tap share.');
  assert.deepEqual(st.images, ['abc123']);
  voice.stop();
});

test('a reply without a screenshot shows none', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { st, voice } = scenario();
  voice.start();
  await flush();
  st.replies = [{ seq: 1, request_id: '1', text: 'Done.' }];
  t.mock.timers.tick(VOICE.slow + 1);
  await flush();
  assert.deepEqual(st.images, []);
  voice.stop();
});

test('soft speech: no word in 2.2 s turns it sideways; a word turns it back; "didn\'t catch that" turns it for a while', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { st, target } = scenario();
  target.dispatchEvent(new Event('pointerdown'));
  t.mock.timers.tick(VOICE.hold + 1);
  t.mock.timers.tick(VOICE.lowVoice + 1);
  assert.equal(st.sides.at(-1), true, 'nobody said anything: it offers its ear');
  st.recognition.onresult({ results: [[{ transcript: 'hi' }]] });
  assert.equal(st.sides.at(-1), false, 'heard something: turns back');
  st.recognition.onresult({ results: [[{ transcript: '' }]] });
  st.text = '';
  target.dispatchEvent(new Event('pointerdown'));
  t.mock.timers.tick(VOICE.hold + 1);
  target.dispatchEvent(new Event('pointerup'));            // released without saying anything
  await flush();
  assert.equal(st.captions.at(-1), 'mascot.voice.didntCatch');
  assert.equal(st.sides.at(-1), true);
  t.mock.timers.tick(VOICE.didntCatch + 1);
  assert.equal(st.sides.at(-1), false);
});

test('a permission request: the mascot asks, shows the command and opens the microphone for the "yes"', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { st, voice } = scenario();
  voice.start();
  await flush();
  st.replies = [{ seq: 1, request_id: '', text: 'Can I run a command? Say yes or no.', show: 'pytest -q', permission: 'abcde' }];
  t.mock.timers.tick(VOICE.slow + 1);
  await flush();
  assert.equal(st.attachments.at(-1), 'pytest -q');
  st.recognition = null;
  st.spoken.at(-1).onend();
  await flush();
  assert.ok(st.recognition, 'opened the microphone without holding');
  assert.equal(st.recognition.continuous, false, 'a single sentence');
  st.recognition.onresult({ results: [[{ transcript: 'yes' }]] });
  st.recognition.stop();
  await flush();
  assert.deepEqual(st.sent, ['yes']);
  voice.stop();
});

test('a voice session restarted on the computer is heard from its first reply', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { st, voice } = scenario();
  st.session = 'aaaa1111';
  st.replies = [{ seq: 7, request_id: '7', text: 'an old reply' }];
  voice.start();
  await flush();
  st.session = 'bbbb2222';                       // Claude Code restarted: the count starts over
  st.replies = [{ seq: 1, request_id: '1', text: 'Hello again.' }];
  t.mock.timers.tick(VOICE.slow + 1);
  await flush();
  t.mock.timers.tick(VOICE.fast + 1);
  await flush();
  assert.deepEqual(st.spoken.map((u) => u.text), ['Hello again.']);
  voice.stop();
});

test('an announcement is spoken and captioned, and leaves the link box alone', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { st, voice } = scenario();
  voice.announce({ text: "Time's up: pizza.", alert: 'timer:1f2e3d4c' });   // resolves when the speech ends
  await flush();
  assert.equal(st.captions.at(-1), "Time's up: pizza.");
  assert.equal(st.spoken.at(-1).text, "Time's up: pizza.");
  assert.deepEqual(st.attachments, [], 'the link from an earlier reply stays');
  assert.equal(st.states.at(-1), 'talking');
});

test('an alert mood holds above a pat for its seconds, below the voice', () => {
  const cycle = createCycle();
  cycle.touched(0);
  cycle.alert('pointing', 6, 0);
  assert.equal(cycle.mood(1), 'pointing');
  cycle.setVoice('talking');
  assert.equal(cycle.mood(2), 'talking');
  cycle.setVoice(null);
  assert.notEqual(cycle.mood(7), 'pointing');
  cycle.cheer(10);
  assert.equal(cycle.mood(10.5), 'happy');
});

test('"Cody, take a screenshot" is answered on the spot: the picture shows and the word is spoken, no thinking, no poll', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { st, voice, target } = scenario();
  st.quick = { text: 'Screenshot taken. Tap share to send it.', image: 'q1' };
  voice.start();
  await flush();
  target.dispatchEvent(new Event('pointerdown'));
  t.mock.timers.tick(VOICE.hold + 1);
  st.recognition.onresult({ results: [[{ transcript: 'take a screenshot' }]] });
  target.dispatchEvent(new Event('pointerup'));
  await flush();
  assert.deepEqual(st.sent, ['take a screenshot']);
  assert.ok(!st.states.includes('thinking'), 'no round trip through Claude');
  assert.deepEqual(st.images, ['q1']);
  assert.equal(st.spoken.at(-1).text, 'Screenshot taken. Tap share to send it.');
  assert.equal(st.states.at(-1), 'talking');
  voice.stop();
});

test('"how much usage do I have left?" is spoken and the two numbers stay in the box at the bottom', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { st, voice, target } = scenario();
  st.quick = { text: 'Session: 42% used, resets at 10:00. Week: 10% used, resets on Monday at 10:00.', image: null, show: 'session 42% · week 10%' };
  voice.start();
  await flush();
  target.dispatchEvent(new Event('pointerdown'));
  t.mock.timers.tick(VOICE.hold + 1);
  st.recognition.onresult({ results: [[{ transcript: 'how much usage do I have left' }]] });
  target.dispatchEvent(new Event('pointerup'));
  await flush();
  assert.equal(st.attachments.at(-1), 'session 42% · week 10%');
  assert.deepEqual(st.images, [], 'no picture');
  assert.equal(st.spoken.at(-1).text, 'Session: 42% used, resets at 10:00. Week: 10% used, resets on Monday at 10:00.');
  voice.stop();
});

test('the word as recognition writes it: other spellings, any accent, and the command keeps its own accents', () => {
  assert.deepEqual(findCommand('Cory what time is it'), { woke: true, command: 'what time is it' });
  assert.deepEqual(findCommand('KODI, stop'), { woke: true, command: 'stop' });
  assert.equal(findCommand('the code is ready').woke, false, '"code" is a word people say all day');
  setLanguage('pt-BR', { save: false });
  try {
    assert.deepEqual(findCommand('Córy, você está aí?'), { woke: true, command: 'você está aí?' });
    assert.deepEqual(findCommand('ei kódi que horas são'), { woke: true, command: 'que horas são' });
    assert.deepEqual(findCommand('CLÓVIS'), { woke: true, command: '' });
    assert.equal(findCommand('o código está pronto').woke, false);
    assert.equal(findCommand('acorde cedo').woke, false, 'the word inside another word does not count');
  } finally {
    setLanguage('en', { save: false });
  }
});

// a wake word alone on fake recognition sessions: say(texts) is one result event; each text may be a list of guesses
function listener(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const sessions = [];
  class Recognizer { constructor() { sessions.push(this); } start() { this.onstart?.(); } stop() { this.onend?.(); } abort() {} }
  const st = { woke: 0, partial: [], commands: [], gaveUp: 0, heard: 0, trouble: [], denied: 0 };
  const wake = createWakeWord({
    Recognizer, onWake: () => st.woke++, onPartial: (x) => st.partial.push(x), onCommand: (c) => st.commands.push(c),
    onGiveUp: () => st.gaveUp++, onHeard: () => st.heard++, onTrouble: (e) => st.trouble.push(e), onDenied: () => st.denied++,
  });
  // a final sentence is sent once nothing more is heard for WAKE.settle: the helper lets that time pass
  const say = (texts, final = true) => {
    sessions.at(-1).onresult({ results: texts.map((x, i) => Object.assign(
      [].concat(x).map((transcript) => ({ transcript })), { isFinal: final && i === texts.length - 1 })) });
    if (final) t.mock.timers.tick(WAKE.settle + 1);
  };
  return { wake, st, sessions, say };
}

test('"Cody" is often recognition\u2019s second guess: the word is looked for in every guess', (t) => {
  const { wake, st, sessions, say } = listener(t);
  wake.start();
  assert.equal(sessions.at(-1).maxAlternatives, WAKE.guesses, 'more than one guess is asked for');
  say([['rode what time is it', 'Cody what time is it']]);
  assert.equal(st.woke, 1);
  assert.deepEqual(st.commands, ['what time is it']);
  say([['nothing here', 'nor here']]);
  assert.equal(st.commands.length, 1, 'no word in any guess: not a command');
  wake.stop();
});

test('the microphone left open takes the next sentence without the word, and a long one is not cut short', (t) => {
  const { wake, st, say } = listener(t);
  assert.equal(wake.open(), false, 'not while the wake word is off');
  wake.start();
  assert.equal(wake.open(5000), true);
  assert.equal(wake.awake, true);
  t.mock.timers.tick(4000);
  say(['and what about'], false);                           // still talking when the wait would have ended
  t.mock.timers.tick(4000);
  assert.equal(st.gaveUp, 0, 'every word pushes the end of the wait');
  say(['and what about tomorrow']);
  assert.deepEqual(st.commands, ['and what about tomorrow']);
  assert.equal(st.woke, 0, 'it was already listening: no wake, no buzz');
  assert.equal(wake.awake, false);
  wake.open(5000);
  t.mock.timers.tick(5001);
  assert.equal(st.gaveUp, 1, 'nobody went on: it goes back to waiting for the word');
  wake.open(5000);
  wake.rest();
  t.mock.timers.tick(6000);
  assert.equal(st.gaveUp, 1, 'put to rest (the mascot is about to speak): no giving up later');
  wake.stop();
});

test('the light\u2019s signals: any speech is heard; a real failure is told, silence is not; permission denied turns it off', (t) => {
  const { wake, st, sessions, say } = listener(t);
  wake.start();
  assert.deepEqual(st.trouble, [null], 'a session that starts is fine');
  say(['just talking'], false);
  assert.equal(st.heard, 1, 'heard, though it is not for Cody');
  assert.equal(st.woke, 0);
  sessions.at(-1).onerror({ error: 'no-speech' });
  sessions.at(-1).onerror({ error: 'aborted' });
  assert.deepEqual(st.trouble, [null]);
  sessions.at(-1).onerror({ error: 'audio-capture' });
  assert.deepEqual(st.trouble, [null, 'audio-capture']);
  sessions.at(-1).onend();
  t.mock.timers.tick(WAKE.restart + 1);
  assert.deepEqual(st.trouble, [null, 'audio-capture', null], 'it starts again and is fine again');
  sessions.at(-1).onerror({ error: 'not-allowed' });
  assert.equal(st.denied, 1);
  assert.equal(wake.active, false);
});

test('a session that neither hears nor ends is started again', (t) => {
  const { wake, sessions, say } = listener(t);
  wake.start();
  assert.equal(sessions.length, 1);
  t.mock.timers.tick(WAKE.stale - 1000);
  say(['still here'], false);                               // a result: the session is alive, the count starts over
  t.mock.timers.tick(WAKE.stale - 1000);
  assert.equal(sessions.length, 1);
  t.mock.timers.tick(1001);
  assert.equal(sessions.length, 2, 'silent for too long: a fresh session');
  sessions[0].onend();                                      // the old one ending late changes nothing
  t.mock.timers.tick(WAKE.restart + 1);
  assert.equal(sessions.length, 2);
  wake.stop();
});

// "Cody, <question>" answered out loud, up to the end of the speech
async function asked(t, { announce = false } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const s = scenario();
  const { st, voice } = s;
  s.say = (words, final = true) => {
    st.recognition.onresult({ results: [Object.assign([{ transcript: words }], { isFinal: final })] });
    if (final) t.mock.timers.tick(WAKE.settle + 1);        // the sentence is sent once nothing more is heard
  };
  voice.listen(true);
  voice.start();
  await flush();
  if (announce) voice.announce({ text: 'Claude finished.', alert: 'done' });
  else {
    s.say('cody what time is it');
    await flush();
    st.replies = [{ seq: 1, request_id: '1', text: 'Three. Anything else?' }];
    t.mock.timers.tick(VOICE.fast + 1);
  }
  await flush();
  st.spoken.at(-1).onend();
  await flush();
  return s;
}

test('after an answer the microphone stays open: what you say next goes without "Cody"', async (t) => {
  const { st, voice, say } = await asked(t);
  assert.deepEqual(st.sent, ['what time is it']);
  assert.equal(st.states.at(-1), 'listening', 'the face attends');
  assert.equal(st.awake.at(-1), true, 'the light grows and shrinks');
  assert.equal(st.captions.at(-1), 'Three. Anything else?', 'the answer stays in the caption');
  say('and in Tokyo');
  await flush();
  assert.deepEqual(st.sent, ['what time is it', 'and in Tokyo']);
  assert.equal(st.awake.at(-1), false);
  assert.equal(st.states.at(-1), 'thinking');
  voice.stop();
});

test('nobody goes on: the microphone closes by itself and the answer is still there to read', async (t) => {
  const { st, voice, say } = await asked(t);
  t.mock.timers.tick(VOICE.followUp + 1);
  assert.equal(st.awake.at(-1), false);
  assert.equal(st.states.at(-1), null, 'the face goes back to its own life');
  assert.equal(st.captions.at(-1), 'Three. Anything else?', 'giving up does not wipe the answer');
  say('talking to someone else');
  await flush();
  assert.deepEqual(st.sent, ['what time is it'], 'the word is needed again');
  voice.stop();
});

test('the microphone does not open after an announcement, nor when the viewer turned that off', async (t) => {
  const told = await asked(t, { announce: true });
  assert.ok(!told.st.awake.includes(true), 'a heads-up is not a conversation');
  told.voice.stop();
  t.mock.timers.reset();
  const off = scenario();
  off.st.followUp = false;
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  off.voice.listen(true);
  off.voice.start();
  await flush();
  off.st.recognition.onresult({ results: [Object.assign([{ transcript: 'cody hello' }], { isFinal: true })] });
  t.mock.timers.tick(WAKE.settle + 1);
  await flush();
  off.st.replies = [{ seq: 1, request_id: '1', text: 'Hi.' }];
  t.mock.timers.tick(VOICE.fast + 1);
  await flush();
  off.st.spoken.at(-1).onend();
  await flush();
  assert.equal(off.st.awake.at(-1), false);
  assert.equal(off.st.states.at(-1), null);
  off.voice.stop();
});

test('the clip: a picture from this device goes to the voice session, and the face waits for the answer', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { st, voice } = scenario();
  voice.start();
  await flush();
  const photo = { size: 2_000_000, type: 'image/jpeg' };
  await voice.sendPicture(photo);
  assert.deepEqual(st.pictures, [photo]);
  assert.equal(st.captions.at(-1), 'mascot.voice.you:mascot.voice.picture', 'what was sent shows like what you say');
  assert.equal(st.states.at(-1), 'thinking');
  st.replies = [{ seq: 1, request_id: '9', text: 'A cat on a keyboard.' }];
  t.mock.timers.tick(VOICE.fast + 1);
  await flush();
  assert.equal(st.spoken.at(-1).text, 'A cat on a keyboard.', 'and the answer is spoken');
  voice.stop();
});

test('the clip refuses a picture too big to send, and says when the voice session is closed', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { st, voice } = scenario();
  await voice.sendPicture({ size: VOICE.pictureBytes + 1, type: 'image/png' });
  assert.deepEqual(st.pictures, [], 'never sent');
  assert.equal(st.captions.at(-1), 'mascot.voice.pictureTooBig');
  st.pictureFails = 503;
  await voice.sendPicture({ size: 10, type: 'image/png' });
  assert.equal(st.captions.at(-1), 'mascot.voice.noChannel');
  assert.equal(st.states.at(-1), null);
  await voice.sendPicture(null);
  assert.equal(st.pictures.length, 0, 'no picture chosen: nothing happens');
});

test('"Hey Cody" wakes it, and after the greeting a near miss of the name counts too', () => {
  assert.deepEqual(findCommand('hey Cody take a screenshot'), { woke: true, command: 'take a screenshot' });
  assert.deepEqual(findCommand('Hey code, run the tests'), { woke: true, command: 'run the tests' });
  assert.deepEqual(findCommand('okay cold'), { woke: true, command: '' });
  assert.equal(findCommand('hey, the code is ready').woke, false, 'the name comes right after the greeting');
  assert.equal(findCommand('cold outside today').woke, false, 'a near miss alone wakes nothing');
  setLanguage('pt-BR', { save: false });
  try {
    assert.deepEqual(findCommand('ei Cody, tira um print'), { woke: true, command: 'tira um print' });
    assert.deepEqual(findCommand('Hey code que horas são'), { woke: true, command: 'que horas são' });
    assert.deepEqual(findCommand('e aí código, roda os testes'), { woke: true, command: 'roda os testes' });
    assert.equal(findCommand('o código está pronto').woke, false);
  } finally { setLanguage('en', { save: false }); }
});
