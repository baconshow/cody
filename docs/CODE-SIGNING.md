# Code signing policy

Free code signing provided by [SignPath.io](https://signpath.io), certificate by
[SignPath Foundation](https://signpath.org).

This is the policy Cody follows for the Windows installer (`CodySetup.exe`) and the programs inside it (`Cody.exe`,
`cody-cli.exe`). Until the first signed release is out, the installer is not signed, and Windows says so.

## What gets signed

Only files built from this repository by its own GitHub Actions workflow
([`windows-app.yml`](../.github/workflows/windows-app.yml)), on a tag that points at a commit on `main`. Nothing built
on a person's computer is signed. Third-party programs bundled in the installer (the Python runtime and the libraries
PyInstaller collects) keep their own signatures, or none.

## Who does what

| Role | Who | What they do |
|---|---|---|
| Authors | [the committers of this repository](https://github.com/baconshow/cody/graphs/contributors) with write access | Write the code. Their changes reach `main` through a pull request with every check passing. |
| Reviewers | [@baconshow](https://github.com/baconshow) | Review every change that comes from someone without write access, before it is merged. |
| Approvers | [@baconshow](https://github.com/baconshow) | Approve each signing request, one release at a time. |

Everyone in these roles uses two-factor authentication on GitHub and on SignPath.

## Every release is approved by hand

A signed release needs a person to approve it. The approver checks that the tag is on `main`, that the workflow run
is the one for that tag, and that the checks passed.

## Privacy

Cody does not transfer any information to other networked systems unless specifically requested by the user or the
person installing or operating it. What it can send, and only after you turn it on, is listed in
[PRIVACY.md](../PRIVACY.md): your words to your own Claude Code, the update check to GitHub, the text to speak to
ElevenLabs when you bring your own key, and your own devices through your own Tailscale network.

## Uninstall

Windows Settings > Apps > Installed apps > Cody > Uninstall. It removes the program, the "start with Windows" entry
and Cody's hooks from Claude Code's settings. Your settings and memory stay in `%LOCALAPPDATA%\cody` until you delete
that folder.

## Something wrong with a signed file?

Report it in [SECURITY.md](../SECURITY.md)'s way, or to SignPath Foundation at
[signpath.org](https://signpath.org). A release signed by mistake is taken down and its signature reported for
revocation.
