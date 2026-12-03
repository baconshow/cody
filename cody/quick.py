"""What Cody answers on the spot, without a round trip through Claude: the things this computer already knows (the
clock, the date, the timers, what the Claude Code sessions are doing) and the smallest talk ("hi", "thanks").

Recognition is strict on purpose. The whole sentence has to be one of the known questions, after the wake word and
a "please" are taken off: "what time is it" is answered here, "what time is it in Tokyo" is not, and goes to Claude
like anything else. A shortcut that swallows a real request is worse than no shortcut.

  answer(text, language) → the sentence to say, or None when the text is not one of these

Standard library only.
"""
from __future__ import annotations

import json
import math
import re
import time
from datetime import datetime
from pathlib import Path

from cody import hooks, timers

MAX_LISTED = 3                         # timers said one by one; past that, only how many
RECENT_S = 6 * 3600                    # a session counts while its last event is this fresh
_EDGES = re.compile(r"^(?:(?:hey|ei|oi|ok|okay)\s+)?cody\b[\s,]*|[\s,]*\b(?:cody|please|por\s+favor|pfv)$", re.I)
_PUNCTUATION = re.compile(r"[?!.,;:¿¡\"]+")
KINDS = {
    "time": r"que\s+horas?\s+(s[aã]o|[eé])(\s+agora)?|what\s+time\s+is\s+it(\s+now)?|what(\s+i|')?s\s+the\s+time",
    "date": r"que\s+dia\s+[eé](\s+hoje)?|qual\s+[eé]\s+a\s+data(\s+de\s+hoje)?|what\s+day\s+is\s+it(\s+today)?"
            r"|what(\s+i|')?s\s+the\s+date(\s+today)?|what(\s+i|')?s\s+today'?s\s+date",
    "hello": r"|oi|ol[aá]|hey|hi|hello|e\s+a[ií]",
    "hear": r"(voc[eê]\s+)?(t[aá]|est[aá])\s+(me\s+ouvindo|a[ií])|can\s+you\s+hear\s+me|are\s+you\s+there",
    "thanks": r"(muito\s+)?(obrigad[oa]|brigad[oa])|valeu|thanks(\s+a\s+lot)?|thank\s+you(\s+very\s+much)?",
    # "is Claude done?": answered from the events the hooks write (cody/hooks.py), which say start, done or needs you
    "sessions": r"(o\s+)?claude\s+(j[aá]\s+)?(terminou|acabou)"
                r"|(qual|como)\s+(([eé]|est[aá]|t[aá])\s+)?o\s+status\s+d(a|as|aquela)\s+sess(ão|ao|ões|oes)(\s+que\s+(estava|tava)\s+rodando)?"
                r"|como\s+(est[aã]o|t[aã]o)\s+as\s+sess(ões|oes)"
                r"|(is|has)\s+claude\s+(done|finished)(\s+yet)?|what(\s+i|')?s\s+the\s+status\s+of\s+(the|my)\s+sessions?"
                r"|how\s+are\s+(the|my)\s+sessions(\s+doing)?",
    "timers": r"quais\s+(cron[oô]metros|timers|alarmes)\s+(est[aã]o|t[aã]o)\s+rodando"
              r"|(tem|h[aá])\s+(algum\s+)?(cron[oô]metro|timer|alarme)\s+rodando"
              r"|what\s+timers\s+are\s+running|(are\s+there\s+)?any\s+timers\s+running|list\s+(my\s+|the\s+)?timers",
}
_KINDS = {kind: re.compile(pattern, re.I) for kind, pattern in KINDS.items()}
TEXT = {
    "en": {"time": "It is {hour}:{minute:02d}.", "time_one": "It is {hour}:{minute:02d}.",
           "date": "Today is {weekday}, {month} {day}.", "hello": "Hi, I am here.", "hear": "I hear you.",
           "thanks": "You are welcome.", "no_timers": "No timer is running.",
           "timers_one": "One timer is running: {list}.", "timers": "{count} timers are running: {list}.",
           "timers_many": "{count} timers are running.", "left_one": "{label}, one minute left",
           "left": "{label}, {minutes} minutes left", "unnamed": "a timer",
           "no_sessions": "I have not seen a Claude Code session lately.",
           "one": {"start": "Claude is still working.", "done": "Claude has finished.", "needs_you": "Claude is waiting for you."},
           "many": {"start": "{n} working", "needs_you": "{n} waiting for you", "done": "{n} done"},
           "weekdays": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
           "months": ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
                      "November", "December"]},
    "pt-BR": {"time": "Agora são {hour}:{minute:02d}.", "time_one": "Agora é {hour}:{minute:02d}.",
              "date": "Hoje é {weekday}, {day} de {month}.", "hello": "Oi, tô aqui.", "hear": "Tô ouvindo.",
              "thanks": "De nada.", "no_timers": "Nenhum cronômetro rodando.",
              "timers_one": "Um cronômetro rodando: {list}.", "timers": "{count} cronômetros rodando: {list}.",
              "timers_many": "{count} cronômetros rodando.", "left_one": "{label}, falta um minuto",
              "left": "{label}, faltam {minutes} minutos", "unnamed": "um cronômetro",
              "no_sessions": "Não vi nenhuma sessão do Claude Code por agora.",
              "one": {"start": "O Claude ainda está trabalhando.", "done": "O Claude terminou.",
                      "needs_you": "O Claude está esperando você."},
              "many": {"start": "trabalhando: {n}", "needs_you": "esperando você: {n}", "done": "terminadas: {n}"},
              "weekdays": ["segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado",
                           "domingo"],
              "months": ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro",
                         "outubro", "novembro", "dezembro"]},
}


def kind_of(text: str) -> str | None:
    """Which of the known questions the whole sentence is, or None."""
    bare = _PUNCTUATION.sub(" ", text)
    previous = None
    while previous != bare:                    # "hey Cody, what time is it, please": both ends come off
        previous, bare = bare, _EDGES.sub("", bare.strip()).strip()
    bare = re.sub(r"\s+", " ", bare)
    return next((kind for kind, pattern in _KINDS.items() if pattern.fullmatch(bare)), None)


def _timers(texts: dict, timers_path: Path | None, now: float) -> str:
    running = [t for t in timers.read(timers_path) if t["ends_at"] > now]
    if not running:
        return texts["no_timers"]
    if len(running) > MAX_LISTED:
        return texts["timers_many"].format(count=len(running))
    parts = []
    for timer in running:
        minutes = max(1, math.ceil((timer["ends_at"] - now) / 60))
        parts.append(texts["left_one" if minutes == 1 else "left"].format(label=timer["label"] or texts["unnamed"], minutes=minutes))
    return texts["timers_one" if len(running) == 1 else "timers"].format(count=len(running), list="; ".join(parts))


def _sessions(texts: dict, events_path: Path | None, now: float) -> str:
    """What each recent session did last, from the hooks' file: one session in a sentence, several as a count."""
    last = {}
    try:
        lines = (events_path or hooks.events_file()).read_text(encoding="utf-8").splitlines()
    except OSError:
        lines = []
    for line in lines:
        try:
            event = json.loads(line)
        except ValueError:
            continue
        if (isinstance(event, dict) and event.get("e") in texts["one"] and isinstance(event.get("t"), (int, float))
                and now - event["t"] <= RECENT_S):
            last[str(event.get("s") or "")] = event["e"]
    if not last:
        return texts["no_sessions"]
    if len(last) == 1:
        return texts["one"][next(iter(last.values()))]
    kinds = list(last.values())
    parts = [texts["many"][kind].format(n=kinds.count(kind)) for kind in ("start", "needs_you", "done") if kind in kinds]
    return ", ".join(parts).capitalize() + "."


def answer(text: str, language: str = "en", clock=time.time, timers_path: Path | None = None,
           events_path: Path | None = None) -> str | None:
    """The sentence to say for one of the known questions, in the configured language; None for anything else."""
    kind = kind_of(text)
    if kind is None:
        return None
    texts = TEXT.get(language, TEXT["en"])
    now = clock()
    moment = datetime.fromtimestamp(now)
    if kind == "time":
        return texts["time_one" if moment.hour in (0, 1) else "time"].format(hour=moment.hour, minute=moment.minute)
    if kind == "date":
        return texts["date"].format(weekday=texts["weekdays"][moment.weekday()], month=texts["months"][moment.month - 1], day=moment.day)
    if kind == "timers":
        return _timers(texts, timers_path, now)
    if kind == "sessions":
        return _sessions(texts, events_path, now)
    return texts[kind]
