"""The installed app: a hung Cody on the port is replaced, anything else is left alone."""
import unittest
from unittest import mock

from cody import tray


class HungCodyTest(unittest.TestCase):
    NETSTAT = ("  TCP    127.0.0.1:7420         0.0.0.0:0              LISTENING       4242\n"
               "  TCP    127.0.0.1:7420         127.0.0.1:49158        CLOSE_WAIT      4242\n")

    def fake(self, listing):
        calls = []

        def run(cmd, **kwargs):
            calls.append(cmd[0])
            out = {"netstat": self.NETSTAT, "tasklist": listing}.get(cmd[0], "")
            return mock.Mock(stdout=out, returncode=0)
        return run, calls

    def test_finds_the_listener(self):
        run, _ = self.fake("")
        self.assertEqual(tray.port_owner(7420, run=run), 4242)
        self.assertIsNone(tray.port_owner(7421, run=run))

    def test_ends_only_a_process_with_our_name(self):
        with mock.patch.object(tray.sys, "platform", "win32"), mock.patch.object(tray.sys, "frozen", True, create=True), \
                mock.patch.object(tray.sys, "executable", r"C:\Programs\Cody\Cody.exe"):
            run, calls = self.fake('"Cody.exe","4242","Console","1","90.000 K"')
            self.assertTrue(tray.end_hung_cody(7420, run=run))
            self.assertEqual(calls[-1], "taskkill")
            run, calls = self.fake('"postgres.exe","4242","Console","1","90.000 K"')
            self.assertFalse(tray.end_hung_cody(7420, run=run))
            self.assertNotIn("taskkill", calls)

    def test_never_from_a_checkout(self):
        run, calls = self.fake('"python.exe","4242"')
        with mock.patch.object(tray.sys, "frozen", False, create=True):
            self.assertFalse(tray.end_hung_cody(7420, run=run))
        self.assertEqual(calls, [])

    def test_a_closed_port_does_not_answer(self):
        self.assertFalse(tray.answers("http://127.0.0.1:9/", timeout=1))


if __name__ == "__main__":
    unittest.main()
