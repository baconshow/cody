// wake-word.js — the wake word for voice commands: while the page is visible, the phone keeps listening and, when
// it hears "Hey Cody" (or "Cody", "Claude", or one of the many things recognition writes instead: "Kodi", "Cory",
// "códi", and after "hey" also "code" or "cold"), what comes after it is the command. If only the word was said, the face stays listening and the next sentence is
// the command. After an answer the microphone may stay open for a while (open): what is said then is the command,
// with no word needed, so a conversation does not start with "Cody" every time. It is the same speech recognition as
// holding the face (in Chrome on Android, Google's service); it stops by itself after a silence and starts again,
// and on Android each restart may beep.
//
// Recognition offers more than one guess for what it heard; the word is looked for in all of them, since "Cody" is
// often the second guess. Accents and capitals do not matter. A session that went quiet for too long without ever
// ending (it happens) is started again.
//
// Recognition in Portuguese writes "Cody" as "code" most of the time. So "code" or "cold" said alone, once or a few
// times ("code, code, code"), is somebody calling it, in either language; and in Portuguese, where no sentence
// starts with those words, they also count at the start of a sentence ("code abre a página").
//
// A sentence is not sent the moment recognition calls a piece of it final: a breath in the middle ("open... the
// page") makes a piece final, and what came after it used to arrive alone, as a second command. It is sent when
// nothing more is heard for WAKE.settle.
//
//   findCommand(text) → { woke, command }   whether the wake word is there and what came after it
//   createWakeWord({ Recognizer, onWake, onPartial, onCommand, onGiveUp, onDenied, onHeard, onTrouble }) →
//     { start(), stop(), pause(), resume(), open(ms), rest(), active, awake }
//     onWake()            heard only the word: waits for the command
//     onPartial(text)     what can already be shown of the command while it is being spoken
//     onCommand(text)     the whole command, to send
//     onGiveUp()          it was waiting for a command and nobody said anything within the wait
//     onDenied()          the browser denied the microphone: listening turns off
//     onHeard()           recognition heard speech, whatever it was (the light can show the microphone is alive)
//     onTrouble(error)    recognition failed for a reason worth telling ('audio-capture', 'network'...); null: fine again
//     open(ms)            waits for a command now, without the word, for ms (after an answer)

import { joinTranscript } from './transcript.js';
import { language, locale } from './i18n.js';

// wait: how long it waits for the command after the word · stale: a session silent this long is started again
// settle: how long after a final piece it waits for more of the same sentence before sending it
export const WAKE = Object.freeze({ wait: 8000, restart: 350, minimum: 2, stale: 45000, guesses: 4, settle: 900 });
// "Cody" or "Claude" as recognition tends to write them, without accents (the text is compared without them too)
const NAMES = Object.freeze({
  en: ['cody', 'kody', 'codi', 'kodi', 'codie', 'codey', 'cory', 'corey', 'kory', 'claude', 'claud', 'cloud', 'clod', 'clode'],
  'pt-BR': ['cody', 'kody', 'codi', 'kodi', 'codie', 'cory', 'cori', 'kori', 'coudi', 'claude', 'claud', 'claudi', 'claudio',
    'cloud', 'clode', 'clodi', 'clovis'],
});
// "Hey Cody": after a greeting the name is certain enough to accept what recognition writes when it misses it
// ("hey code", "ei cold"). Alone, those are words people say all day, so they wake nothing.
const HEY = Object.freeze({
  en: ['hey', 'hay', 'hei', 'hi', 'ok', 'okay', 'yo'],
  'pt-BR': ['hey', 'hei', 'ei', 'ey', 'rei', 'oi', 'ok', 'okay', 'okei', 'e ai'],
});
const NEAR = Object.freeze({
  en: ['code', 'codes', 'coded', 'cold', 'coat', 'coda', 'cote', 'kobe', 'cozy', 'gaudy'],
  'pt-BR': ['code', 'cold', 'coda', 'codigo', 'cote', 'kobe', 'corde', 'cod', 'kod', 'cory', 'gode'],
});
const QUIET = new Set(['no-speech', 'aborted']);          // not trouble: nobody spoke, or it was stopped on purpose
const DENIED = new Set(['not-allowed', 'service-not-allowed']);
const END = String.raw`\b[\s,.!?:;-]*`;
const group = (words) => `(?:${words.join('|').replace(/ /g, String.raw`\s+`)})`;
// the greeting with a name or a near miss, or the name alone
const word = (lang) => new RegExp(
  String.raw`\b${group(HEY[lang])}[\s,]+${group([...NAMES[lang], ...NEAR[lang]])}${END}|\b${group(NAMES[lang])}${END}`, 'i');
const WORD = Object.freeze({ en: word('en'), 'pt-BR': word('pt-BR') });
// what recognition writes for "Cody" said by itself; kept short, since these are also everyday words
const CALL = ['code', 'codes', 'cold', 'cod', 'kod', 'coude', 'coud'];
const ALONE = new RegExp(String.raw`^\s*(?:${group(CALL)}${END}){1,4}$`, 'i');           // "code", "code code code"
const FIRST = new RegExp(String.raw`^\s*(?:${group(CALL)}${END})+(?=\S)`, 'i');         // "code abre a página" (pt-BR only)

// the text without accents, letter for letter (the same length, so a place in one is the same place in the other)
const plain = (text) => text.replace(/[^\u0000-\u007f]/g, (ch) => ch.normalize('NFD')[0]);

export function findCommand(text) {
  const said = String(text || '').normalize('NFC');
  const flat = plain(said);
  const found = (WORD[language()] ?? WORD.en).exec(flat);
  if (found) return { woke: true, command: said.slice(found.index + found[0].length).trim() };
  if (ALONE.test(flat)) return { woke: true, command: '' };
  const first = language() === 'pt-BR' ? FIRST.exec(flat) : null;
  if (first) return { woke: true, command: said.slice(first[0].length).trim() };
  return { woke: false, command: '' };
}

// what was heard: recognition's first guess and, for the last piece, its other guesses
function guesses(results) {
  const texts = [joinTranscript(results)];
  const last = results[results.length - 1];
  for (let i = 1; i < (last?.length || 0); i += 1) texts.push(joinTranscript([...results.slice(0, -1), [last[i]]]));
  return texts;
}

export function createWakeWord({
  Recognizer, onWake, onPartial, onCommand, onGiveUp, onDenied = () => {}, onHeard = () => {}, onTrouble = () => {},
}) {
  const st = { active: false, paused: false, recognition: null, awake: false, giveUp: 0, restart: 0, stale: 0, wait: WAKE.wait,
    settle: 0, pending: '' };

  // waits for the command; every word heard meanwhile pushes the end of the wait further
  function expect(ms = st.wait) {
    st.awake = true;
    st.wait = ms;
    clearTimeout(st.giveUp);
    st.giveUp = setTimeout(() => { st.awake = false; onGiveUp(); }, ms);
  }

  // the sentence may not be over: it is sent when nothing more of it is heard for a moment
  function settle(command) {
    clearTimeout(st.settle);
    st.pending = command;
    st.settle = setTimeout(() => deliver(st.pending), WAKE.settle);
  }

  function deliver(command) {
    st.awake = false;
    st.pending = '';
    clearTimeout(st.settle);
    clearTimeout(st.giveUp);
    onCommand(command);
    st.recognition?.stop();                              // start again clean: the sentence is done
  }

  function hear(e) {
    const results = Array.from(e.results);
    if (!results.length) return;
    watch();
    const heard = guesses(results);
    const final = results[results.length - 1].isFinal;
    if (heard[0]) onHeard();
    // the word is in this session: the command is what follows it; it woke in an earlier session (recognition
    // restarted after the silence) or the microphone was left open: the whole sentence is the command
    const found = heard.map(findCommand).find((f) => f.woke);
    if (!found && !st.awake) return;
    // a piece already final waits in st.pending: what recognition restarted with is the rest of the same sentence
    const said = found ? found.command : heard[0];
    const command = !found && st.pending && !heard[0].startsWith(st.pending) ? `${st.pending} ${said}`.trim() : said;
    if (!st.awake) { expect(WAKE.wait); onWake(); } else if (command) expect();   // still talking: no giving up mid-sentence
    if (command) onPartial(command);
    if (final && command.length >= WAKE.minimum) settle(command);
    else if (command) clearTimeout(st.settle);            // still talking: the sentence goes on
  }

  // a session that neither hears nor ends is started again
  function watch() {
    clearTimeout(st.stale);
    st.stale = setTimeout(() => { halt(); begin(); }, WAKE.stale);
  }

  function begin() {
    if (!st.active || st.paused || st.recognition || !Recognizer) return;
    const recognition = new Recognizer();
    recognition.lang = locale();
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.maxAlternatives = WAKE.guesses;
    recognition.onresult = hear;
    recognition.onstart = () => onTrouble(null);
    recognition.onerror = (e) => {
      if (DENIED.has(e?.error)) {
        st.active = false;
        onDenied();                                      // no microphone permission: the button turns off
      } else if (!QUIET.has(e?.error)) onTrouble(String(e?.error || 'error'));   // silence: onend restarts
    };
    recognition.onend = () => {
      if (st.recognition !== recognition) return;        // an old session ending late
      st.recognition = null;
      clearTimeout(st.restart);
      clearTimeout(st.stale);
      st.restart = setTimeout(begin, WAKE.restart);
    };
    st.recognition = recognition;
    watch();
    try { recognition.start(); } catch { st.recognition = null; }
  }

  function halt() {
    clearTimeout(st.restart);
    clearTimeout(st.stale);
    const recognition = st.recognition;
    st.recognition = null;
    try { recognition?.abort(); } catch { /* already stopped */ }
  }

  return {
    get active() { return st.active; },
    get awake() { return st.awake; },
    start() { st.active = true; begin(); },
    stop() { st.active = false; st.awake = false; st.pending = ''; clearTimeout(st.giveUp); clearTimeout(st.settle); halt(); },
    pause() { st.paused = true; halt(); },
    rest() { st.awake = false; st.pending = ''; clearTimeout(st.giveUp); clearTimeout(st.settle); },   // no longer waiting for a command (the mascot is about to speak)
    resume() { st.paused = false; begin(); },
    // the microphone stays open for a command without the word (after an answer); false when it is not listening
    open(ms = WAKE.wait) {
      if (!st.active || st.paused || !Recognizer) return false;
      expect(ms);
      return true;
    },
  };
}
