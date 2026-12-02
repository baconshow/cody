"""Answers on the spot (cody/quick.py): only a whole known question is answered here; the rest goes to Claude."""
import json
import tempfile
import unittest
from datetime import datetime
from pathlib import Path

from cody import quick, voice

NOON = datetime(2026, 12, 2, 14, 5).timestamp()            # a Wednesday


class KindTest(unittest.TestCase):
    def test_known_questions_in_both_languages(self):
        for text, kind in (("que horas são?", "time"), ("Hey Cody, what time is it, please?", "time"),
                           ("Cody, que dia é hoje", "date"), ("what's the date today", "date"),
                           ("oi Cody", "hello"), ("hey cody", "hello"), ("tá me ouvindo?", "hear"),
                           ("can you hear me", "hear"), ("obrigado, Cody", "thanks"), ("thank you", "thanks"),
                           ("quais cronômetros estão rodando?", "timers"), ("any timers running", "timers"),
                           ("Cody, o Claude já terminou?", "sessions"), ("is Claude done yet", "sessions"),
                           ("Cody, qual o status da sessão que estava rodando?", "sessions"),
                           ("how are my sessions doing", "sessions")):
            self.assertEqual(quick.kind_of(text), kind, text)

    def test_a_request_with_more_in_it_goes_to_claude(self):
        for text in ("what time is it in Tokyo", "que horas são em Lisboa", "obrigado, agora roda os testes",
                     "oi Cody, abre o projeto", "que dia é a reunião", "tell me the time and then run the tests",
                     "cancela o cronômetro", "hi there, fix the login page"):
            self.assertIsNone(quick.kind_of(text), text)


class AnswerTest(unittest.TestCase):
    def test_time_and_date_come_from_the_clock(self):
        self.assertEqual(quick.answer("what time is it", "en", clock=lambda: NOON), "It is 14:05.")
        self.assertEqual(quick.answer("que horas são", "pt-BR", clock=lambda: NOON), "Agora são 14:05.")
        self.assertEqual(quick.answer("what day is it", "en", clock=lambda: NOON), "Today is Wednesday, December 2.")
        self.assertEqual(quick.answer("que dia é hoje", "pt-BR", clock=lambda: NOON), "Hoje é quarta-feira, 2 de dezembro.")

    def test_one_o_clock_in_portuguese_is_singular(self):
        one = datetime(2026, 12, 2, 1, 7).timestamp()
        self.assertEqual(quick.answer("que horas são", "pt-BR", clock=lambda: one), "Agora é 1:07.")

    def test_timers_are_read_from_the_file(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "timers.json"
            self.assertEqual(quick.answer("list timers", "en", clock=lambda: NOON, timers_path=path), "No timer is running.")
            path.write_text(json.dumps({"timers": [
                {"id": "aaaaaaaa", "label": "pizza", "kind": "timer", "ends_at": NOON + 290, "created": NOON},
                {"id": "bbbbbbbb", "label": "", "kind": "timer", "ends_at": NOON + 30, "created": NOON},
                {"id": "cccccccc", "label": "old", "kind": "timer", "ends_at": NOON - 5, "created": NOON - 60}]}), encoding="utf-8")
            self.assertEqual(quick.answer("list timers", "en", clock=lambda: NOON, timers_path=path),
                             "2 timers are running: a timer, one minute left; pizza, 5 minutes left.")
            self.assertEqual(quick.answer("tem algum cronômetro rodando?", "pt-BR", clock=lambda: NOON, timers_path=path),
                             "2 cronômetros rodando: um cronômetro, falta um minuto; pizza, faltam 5 minutos.")

    def test_sessions_are_read_from_the_hooks_file(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "events.jsonl"
            ask = lambda language: quick.answer("is Claude done", language, clock=lambda: NOON, events_path=path)   # noqa: E731
            self.assertEqual(ask("en"), "I have not seen a Claude Code session lately.")
            lines = [{"t": NOON - 90000, "e": "start", "s": "old"}, {"t": NOON - 300, "e": "start", "s": "a"},
                     {"t": NOON - 60, "e": "done", "s": "a"}]
            path.write_text("".join(json.dumps(line) + "\n" for line in lines) + "not json\n", encoding="utf-8")
            self.assertEqual(ask("en"), "Claude has finished.")
            self.assertEqual(ask("pt-BR"), "O Claude terminou.")
            more = lines + [{"t": NOON - 50, "e": "start", "s": "b"}, {"t": NOON - 40, "e": "needs_you", "s": "c"},
                            {"t": NOON - 30, "e": "start", "s": "d"}]
            path.write_text("".join(json.dumps(line) + "\n" for line in more), encoding="utf-8")
            self.assertEqual(ask("en"), "2 working, 1 waiting for you, 1 done.")
            self.assertEqual(ask("pt-BR"), "Trabalhando: 2, esperando você: 1, terminadas: 1.")

    def test_anything_else_is_not_answered_here(self):
        self.assertIsNone(quick.answer("start the server", "en"))


class SayTest(unittest.TestCase):
    def test_a_known_question_never_reaches_the_channel(self):
        with tempfile.TemporaryDirectory() as folder:
            missing = Path(folder) / "channel.json"                 # no channel: anything else would be a 503
            got = voice.say({"text": "Hey Cody, thanks"}, missing, "en")
            self.assertEqual(got, {"request_id": "", "quick": {"text": "You are welcome.", "image": None, "quiet": True}})
            with self.assertRaises(voice.VoiceError):
                voice.say({"text": "thanks, now run the tests"}, missing, "en")


if __name__ == "__main__":
    unittest.main()
