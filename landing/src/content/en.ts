// Textos em inglês. Todas as frases vêm do site aprovado; algumas foram encurtadas (lista no README do projeto).
import type { Content } from './types';

const DOWNLOAD = 'https://github.com/baconshow/cody/releases/latest/download/CodySetup.exe';
const SOURCE = 'https://github.com/baconshow/cody#quick-start-from-source-any-system';
export const LINKS = { DOWNLOAD, SOURCE };

const en: Content = {
  lang: 'en',
  skip: 'Skip to content',
  nav: {
    label: 'Main',
    links: [
      { href: '#does', label: 'What it does' },
      { href: '#say', label: 'Say it' },
      { href: '#phone', label: 'Your phone' },
      { href: '#questions', label: 'Questions' },
    ],
    other: { href: 'pt.html', label: 'PT', aria: 'Página em português', hreflang: 'pt-BR' },
    theme: 'Switch between light and dark',
    download: 'Download',
    menu: 'Sections',
  },
  hero: {
    title: ['Claude Code could do anything.', 'Except hear you.', 'Until yesterday.'],
    lead: 'Cody gives the Claude Code in your terminal ears, a voice and a face.',
    wake: 'Say "Hey Cody" to wake it.',
    get: { windows: 'Windows', installer: 'Installer', mac: 'macOS', linux: 'Linux', source: 'From source' },
    proofLabel: 'What you do not need',
    proof: ['Free and open source, MIT', 'No API key', 'No Cody account', 'Runs on your machine'],
    shots: [
      { src: 'media/cody-at-work.gif', alt: 'Cody reacting to Claude Code: a magnifier while it searches, confetti when the work is done, a spoken request turning into a code change, and Cody asking before a command' },
      { src: 'media/cody-start-server.gif', alt: 'Someone says: Cody, start the server. Claude finds the project, reads its port and starts it, and Cody says the server is up on port 8787' },
    ],
    caption: 'This is the real Cody. The terminals and the cards are drawn, with sample commands.',
  },
  turn: ['Every AI tool wants you staring at a window. You type. You wait. You check again.', 'Cody lets Claude Code step out of that window.'],
  does: {
    eyebrow: '01 / What it does',
    title: 'Ears, a voice, eyes and hands.',
    lead: 'Not another chatbot wearing a costume. Cody connects to the real Claude Code on your computer.',
    items: [
      { tag: 'Ears', title: 'Say "Hey Cody" and talk.', body: 'Your words go straight into a real Claude Code session. Cody answers out loud, in the voice you pick.', image: 'media/voice.jpg', alt: 'Cody turned sideways, listening, with its answer written above it' },
      { tag: 'Eyes', title: 'It watches every session.', body: 'One is done: Cody cheers. One is waiting for your permission: Cody knocks on the screen and tells you.', image: 'media/thinking.jpg', alt: 'Cody with a thought bubble over its head' },
      { tag: 'Hands', title: 'It gets things moving.', body: 'Ask it to edit a file, start a server, set a timer or take a screenshot.', image: 'media/code.jpg', alt: 'Cody typing on a tiny keyboard in front of a monitor full of code' },
      { tag: 'A face', title: 'It redraws itself.', body: 'Ask for a mustache, a party hat or a whole new scene. Or pick a skin: a pumpkin, an aviator, the boss.', image: 'media/skins.jpg', alt: 'Three skins: a pumpkin with a witch hat, an aviator with round glasses, the boss with sunglasses and a moustache' },
    ],
  },
  say: {
    eyebrow: '02 / Say it',
    title: 'Just say it.',
    lead: 'You are on the couch. The computer is across the room. You do not have to walk back to the keyboard.',
    you: 'You',
    cody: 'Cody',
    commands: [
      { say: 'Hey Cody, start the server.', does: 'Claude finds the project, reads its port and starts it. Cody tells you when it is up.' },
      { say: 'Fix the typo on the login page.', does: 'Claude edits the file in your project.' },
      { say: 'Ask the payments session to run the tests.', does: 'Cody sends the instruction to the other session. That session follows its own permissions.' },
      { say: 'Take a screenshot.', does: 'Your screen lands on your clipboard and on your phone, with no round trip to Claude.' },
      { say: 'Check my pending payments.', does: 'Claude looks it up with the MCP tools you connected.' },
      { say: 'How much usage do I have left?', does: 'Your five hour window and your week, said out loud.' },
      { say: 'Hey Cody, open Remote Desktop.', does: 'The Windows app opens on the spot.' },
      { say: 'Remind me about the pizza in twelve minutes.', does: 'A timer that rings wherever Cody is open.' },
    ],
    note: 'When Claude asks for permission, Cody asks you. You say yes or no.',
  },
  work: {
    eyebrow: 'Built for real work',
    title: 'Some days, a chat window is not enough.',
    items: [
      { q: 'Running several projects at once?', a: 'Cody keeps an eye on every Claude Code session. You stop checking each terminal yourself.' },
      { q: 'Working remotely?', a: 'Your phone becomes the remote control for Claude Code.' },
      { q: 'Working alone, remotely?', a: 'Never again. Cody notices when a session finishes or needs you, and says so.' },
      { q: 'Passing work between agents?', a: 'Tell one session to ask another to run the tests. No copying instructions between windows.' },
      { q: 'Need to show Claude your screen?', a: 'Ask for a screenshot. Cody takes it on the spot.' },
      { q: 'Need more than code?', a: 'Use the MCP servers and tools already connected to Claude Code.' },
    ],
  },
  phone: {
    eyebrow: '03 / Anywhere',
    title: 'Your phone is the remote.',
    lead: 'Scan one QR code and talk to Claude Code from wherever you are. It runs on your own private network, so only your own devices get in.',
    image: 'media/screenshot-1-coding.png',
    alt: 'The Cody app open on a phone held sideways',
  },
  connectors: {
    eyebrow: 'Connectors',
    title: 'Your whole stack.',
    punch: 'One sentence away.',
    lead: 'Gmail, Notion, GitHub: whatever you connected to Claude Code now answers to your voice, with the context of the conversation.',
    ask: 'Cody, write the client an email with today\'s summary.',
    note: 'Logos belong to their owners. Shown as examples of tools with MCP servers.',
  },
  cue: { scroll: 'Scroll', talk: 'Click Cody to talk' },
  tagline: { aria: 'Why Cody', text: 'You already have a coding agent. You do not need to keep walking back to its desk.',
    joy: 'And it is a joy to use.' },
  setup: {
    eyebrow: '04 / Your setup',
    title: 'Your machine. Your Claude plan.',
    items: [
      { icon: 'bill', title: 'No new bill', body: 'Cody runs on the Claude plan you already have. No Cody account, no Cody plan.' },
      { icon: 'token', title: 'Light on tokens', body: 'Watching costs zero. A screenshot or a usage check never reaches Claude.' },
      { icon: 'key', title: 'No API key needed', body: 'Nothing to paste to get started.' },
      { icon: 'voice', title: 'Your own voice, if you want one', body: 'Bring your own ElevenLabs key. It is saved on your computer.' },
      { icon: 'cloud', title: 'No Cody cloud', body: 'Cody collects nothing. Your words go to your own Claude Code.' },
      { icon: 'lock', title: 'No lock', body: 'MIT license. Run Cody from source and ask Cody to change its own code.' },
    ],
  },
  install: {
    eyebrow: '05 / Install',
    title: 'Three steps. Then say hey.',
    need: ['You need ', 'Claude Code', ', installed and signed in.'],
    steps: [
      { title: 'Install Cody', body: 'On Windows, open CodySetup.exe. On macOS and Linux, run it from source.' },
      { title: 'Open Cody', body: 'The first run opens the voice session and walks you through the microphone.' },
      { title: 'Say "Hey Cody"', body: 'That is all. The two extras below are yours to add, or not.' },
    ],
    extras: [
      { tag: 'Optional', title: 'A studio voice', body: 'Paste an ElevenLabs key in Settings, under Voice.', link: { href: 'https://elevenlabs.io', label: 'ElevenLabs' } },
      { tag: 'Optional', title: 'Cody on your phone', body: 'One button in Settings sets up your private network with a free Tailscale account.', link: { href: 'https://tailscale.com', label: 'Tailscale' } },
    ],
  },
  free: {
    eyebrow: '06 / Free software',
    title: 'Free to use. Open to change.',
    lead: 'No trial, no tiers, no locked features.',
    free: { price: 'Free', body: 'The whole thing. No trial, no limits, nothing held back.', cta: 'Download' },
    thanks: { price: '$4.99', body: 'Built at night, by one person, after work. This is the thank-you button.', soon: 'Thanks, soon' },
  },
  faq: {
    eyebrow: '07 / Questions',
    title: 'Ready to make Cody yours?',
    items: [
      { tag: 'What it is', q: 'Is Cody a chatbot?', a: 'No. Cody is not an AI of its own. It is a face and a voice for the Claude Code session already on your computer: your own Claude Code, on your own Claude subscription.' },
      { tag: 'Usage', q: 'Does Cody use my Claude tokens?', a: 'Watching Claude Code costs no tokens. What you say to Cody goes to your Claude Code session and counts the same as if you had typed it. Screenshots and usage checks never reach Claude.' },
      { tag: 'What you need', q: 'Do I need a Claude plan?', a: 'You need Claude Code installed and signed in. Cody drives the Claude Code session you already use and adds no cost on top.' },
      { tag: 'Other agents', q: 'Does it work with ChatGPT or Codex?', a: 'Not yet. Cody is built for Claude Code.' },
      { tag: 'Systems', q: 'Does it work on macOS and Linux?', a: 'Yes, from source. Windows is the only system with an installer today, and a few extras are Windows only.' },
      { tag: 'Privacy', q: 'What leaves my computer?', a: "Nothing goes to Cody's author: no analytics, no telemetry. What you say goes to your own Claude Code, as if you had typed it. In Chrome, the browser's speech recognition sends your audio to Google. A cloud voice, if you choose one, receives the text it speaks." },
      { tag: 'Permissions', q: 'Can it run commands without asking?', a: "Claude Code's own permissions decide, the same as when you type. When Claude asks, Cody shows you the command and asks out loud. You say yes or no." },
      { tag: 'The warning', q: 'Why does the voice session show a warning when it starts?', a: 'Voice uses a Claude Code feature that is still a research preview, so Claude Code asks you to confirm it each time.' },
      { tag: 'Who makes it', q: 'Is Cody made by Anthropic?', a: 'No. Cody is an independent fan project, not affiliated with or endorsed by Anthropic.' },
    ],
  },
  end: { title: 'Claude Code has ears now.', punch: 'Give it a face.', talk: 'Talk to Cody' },
  footer: {
    links: [
      { href: 'https://github.com/baconshow/cody', label: 'Source on GitHub' },
      { href: 'https://github.com/baconshow/cody/blob/main/docs/MANUAL.md', label: 'Manual' },
      { href: 'https://github.com/baconshow/cody/blob/main/PRIVACY.md', label: 'Privacy' },
      { href: 'https://github.com/baconshow/cody/blob/main/SECURITY.md', label: 'Security' },
      { href: 'https://github.com/baconshow/cody/blob/main/LICENSE', label: 'MIT license' },
      { href: 'https://github.com/baconshow/cody/blob/main/docs/CODE-SIGNING.md', label: 'Code signing policy' },
    ],
    legal: "Unofficial fan project. Not affiliated with, endorsed by or sponsored by Anthropic. Claude and Claude Code are trademarks of Anthropic, PBC. Not related to Sourcegraph's Cody.",
  },
  legacy: {
    tap: 'Tap Cody and talk', type: 'Type to Cody', listening: 'Listening', talking: 'Cody is talking', thinking: 'Thinking',
    blocked: 'The microphone is blocked. Type to Cody.', asleep: 'Cody is asleep right now. Try again in a while.',
    unreachable: 'Cody could not be reached. Check your connection and try again.',
    hello: 'Hi, I am Cody. Ask me what I can do with your Claude Code.', thanks: 'Say thanks',
  },
  dialog: { close: 'Close', title: 'Say thanks', body: 'Cody stays free either way.', card: 'Card, Apple Pay, Google Pay', cardCta: 'Say thanks, $4.99 ↗', pix: 'Pix', amount: 'Valor', qrAlt: 'Código QR do Pix', copy: 'Copiar código Pix' },
  stage: { label: 'Talk to Cody', close: 'Close ×', tap: 'Tap Cody and talk', placeholder: 'This browser cannot hear you. Type here.', question: 'Your question',
    note: "A preview. Your words go to this site's small server and to Claude for an answer, and are not stored. The Cody you install never talks to this server." },
};
export default en;
