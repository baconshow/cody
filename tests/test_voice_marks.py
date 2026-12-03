"""Acting marks ("[laughs]") only reach a voice model that acts them out (cody/voice.py)."""
import unittest
from unittest import mock

from cody import voice


class SpokenTextTest(unittest.TestCase):
    def test_the_acting_model_gets_the_marks(self):
        self.assertEqual(voice.spoken_text("[laughs] Good one.", "eleven_v3"), "[laughs] Good one.")

    def test_other_models_never_read_a_mark_out_loud(self):
        for text, said in (("[laughs] Good one.", "Good one."), ("Wait. [whispers] It is line 79.", "Wait. It is line 79."),
                           ("Done [clears throat] now", "Done now"), ("[laughs]", "")):
            self.assertEqual(voice.spoken_text(text, "eleven_flash_v2_5"), said, text)

    def test_brackets_that_are_not_marks_stay(self):
        for text in ("See note [1] and list[0].", "Press [Enter] to go on.", "[TODO] fix it"):
            self.assertEqual(voice.spoken_text(text, "eleven_flash_v2_5"), text)

    def test_a_reply_that_is_only_a_mark_is_not_sent_to_a_model_that_would_read_it(self):
        never = AssertionError("must not be called")
        with mock.patch.object(voice, "_api_key", return_value="k"), mock.patch.object(voice, "_ask_eleven", side_effect=never):
            with self.assertRaises(voice.VoiceError) as caught:
                voice._eleven("[laughs]", {"voice_id": "v", "model": "eleven_flash_v2_5"}, "en")
        self.assertEqual(caught.exception.status, 404)

    def test_the_text_sent_has_no_marks(self):
        sent = {}

        def ask(request, limit):
            sent["body"] = request.data.decode("utf-8")
            return b"ID3" + bytes(64)

        with mock.patch.object(voice, "_api_key", return_value="k"), mock.patch.object(voice, "_ask_eleven", side_effect=ask):
            voice._eleven("[laughs] Good one.", {"voice_id": "v", "model": "eleven_flash_v2_5"}, "en")
        self.assertIn('"text": "Good one."', sent["body"])


if __name__ == "__main__":
    unittest.main()
