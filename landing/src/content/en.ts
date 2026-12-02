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
    title: ['Claude Code, by voice.', 'Every session,', 'agent and MCP.'],
    lead: 'Cody is a local voice layer over the Claude Code harness: it listens, talks, watches every session and passes instructions between them.',
    wake: 'The wake word is "Hey Cody".',
    get: { windows: 'Windows', installer: 'Installer', mac: 'macOS', linux: 'Linux', source: 'From source' },
    proofLabel: 'What you do not need',
    proof: ['Free and open source, MIT', 'No API key', 'No Cody account', 'Runs on your machine'],
    shots: [
      { src: 'media/cody-at-work.gif', alt: 'Cody reacting to Claude Code: a magnifier while it searches, confetti when the work is done, a spoken request turning into a code change, and Cody asking before a command' },
      { src: 'media/cody-start-server.gif', alt: 'Someone says: Cody, start the server. Claude finds the project, reads its port and starts it, and Cody says the server is up on port 8787' },
    ],
    caption: 'This is the real Cody. The terminals and the cards are drawn, with sample commands.',
  },
  turn: ['Every AI tool keeps you in a window: you type, you wait, you check again.', 'Cody takes Claude Code out of the window: it tells you when the work is done and asks when it needs you.'],
  does: {
    eyebrow: '01 / What it does',
    title: 'Ears, a voice, eyes and hands.',
    lead: 'Not another model, not another chatbot. It is the real Claude Code on your machine: same sessions, files, tools and permissions. And it already knows you: your CLAUDE.md, your memories and your projects. No chatbot would.',
    items: [
      { tag: 'Ears', title: 'You talk. It becomes a prompt in any session.', body: 'The wake word is "Hey Cody". What you say enters the Claude Code voice session and, when you ask, goes on to any other session, in a terminal or in Claude Desktop.', image: 'media/voice.jpg', alt: 'Cody turned sideways, listening, with its answer written above it' },
      { tag: 'Eyes', title: 'It sees every session.', body: 'Cody reads the events that Claude Code hooks write. It knows which session is working, which one finished and which one waits for your permission, in a terminal or in Claude Desktop\'s Code tab.', image: 'media/thinking.jpg', alt: 'Cody with a thought bubble over its head' },
      { tag: 'Hands', title: 'It runs the harness.', body: 'It passes instructions from one session to another, including which agent and which model to use for the task. It takes screenshots, sets timers and opens apps on your system when you ask. Always under your Claude Code permissions.', image: 'media/code.jpg', alt: 'Cody typing on a tiny keyboard in front of a monitor full of code' },
      { tag: 'A face', title: 'It redraws itself.', body: 'Ask for a mustache or a new scene: Claude writes the scene as data, Cody validates it and wears it. Run from source and it changes its own code.', image: 'media/skins.jpg', alt: 'Three skins: a pumpkin with a witch hat, an aviator with round glasses, the boss with sunglasses and a moustache' },
    ],
  },
  say: {
    eyebrow: '02 / Say it',
    title: 'Just say it.',
    lead: 'From the couch, the kitchen or your phone. You review and steer by voice; Claude Code does the work. Today it listens in English and Portuguese.',
    you: 'You',
    cody: 'Cody',
    commands: [
      { say: 'Cody, what is the status of my sessions?', does: 'Cody answers from the hooks, at no token cost: working, finished or waiting for you.' },
      { say: 'Hey Cody, start that server from yesterday.', does: 'Claude finds the project, reads its port and starts it. Cody tells you when it is up.' },
      { say: 'Fix the typo on the login page.', does: 'Claude edits the file in your project.' },
      { say: 'Ask the payments session to run the tests.', does: 'Cody sends the instruction to the other session. That session follows its own permissions.' },
      { say: 'Take a screenshot now and send it to the payments session.', does: 'Cody captures the screen and hands the file to the session you named.' },
      { say: 'Check my pending payments.', does: 'Claude looks it up with the MCP tools you connected.' },
      { say: 'How much usage do I have left?', does: 'Your five hour window and your week, said out loud.' },
      { say: 'Hey Cody, open Remote Desktop.', does: 'The Windows app opens on the spot.' },
      { say: 'Cody, order me a pizza.', does: 'If Claude Code has access to your browser, it builds the order on the site you are signed in to and asks you to confirm.' },
    ],
    note: 'When Claude asks for permission, Cody asks you. You say yes or no.',
  },
  work: {
    eyebrow: 'Built for real work',
    title: 'Some days, a chat window is not enough.',
    items: [
      { q: 'Several projects at once?', a: 'Cody watches every Claude Code session and tells you what happens in each. You stop checking each terminal yourself.' },
      { q: 'Working remotely?', a: 'Your phone becomes the remote control for Claude Code, over your own private network.' },
      { q: 'Remote and alone?', a: 'Never again. Cody stays with you through the day: it tells you when a session finishes or needs you. It becomes your work partner.' },
      { q: 'Passing work between agents?', a: 'Tell one session to ask another to run the tests. Each one follows its own permissions.' },
      { q: 'Taking screenshots all day while you iterate?', a: 'Ask for one in a sentence. It goes to your clipboard, your phone or the session you name.' },
      { q: 'Using MCP servers?', a: 'Cody uses every one you connected to Claude Code, under Claude Code\'s permissions.' },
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
    lead: 'Every MCP server you connected to Claude Code now answers to your voice, with the context of the conversation and Claude Code\'s permissions.',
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
      { icon: 'cloud', title: 'Nothing goes to a Cody server', body: 'There is no Cody server.\nYour words go to your own Claude Code (Anthropic).\nIn Chrome, speech recognition sends audio to Google.\nElevenLabs gets the text, if you use it.' },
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
    title: 'Proudly free software.',
    lead: 'Free to use, open to change. No trial, no tiers, no locked features.',
    free: { price: 'Free', body: 'The whole thing. No trial, no limits, nothing held back.', cta: 'Download' },
    thanks: { price: '$4.99', body: 'Your thanks takes Cody further. This is the thank-you button.', soon: 'Thanks, soon' },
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
      { tag: 'Privacy', q: 'What leaves my computer?', a: "Nothing goes to Cody's developer: no analytics, no telemetry. What you say stays in your own Claude Code, as if you had typed it. In Chrome, the browser's speech recognition sends your audio to Google. A cloud voice, if you choose one, receives the text it speaks." },
      { tag: 'Permissions', q: 'Can it run commands without asking?', a: 'Cody uses the same permissions you already set in Claude Code. A command that changes something only runs with your approval: Cody shows the command, asks out loud, and you say yes or no.' },
      { tag: 'The warning', q: 'Why does the voice session show a warning when it starts?', a: 'The voice session uses channels, a new Anthropic feature for Claude Code. It is still in development, as a research preview, so Claude Code asks you to confirm it at startup.' },
      { tag: 'Who makes it', q: 'Is Cody made by Anthropic?', a: 'Not yet. Cody is an independent fan project, not affiliated with or endorsed by Anthropic.' },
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
    legal: "Unofficial fan project. Not affiliated with, endorsed by or sponsored by Anthropic. Claude and Claude Code are trademarks of Anthropic, PBC.",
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
