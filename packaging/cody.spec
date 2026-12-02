# PyInstaller spec for the Windows app: one folder with two programs that share the same files.
#   Cody.exe      no console: the tray icon app (starts the server, the mascot and the voice session)
#   cody-cli.exe  console: what Claude Code runs (hooks, voice channel) and the terminal commands
# Build from the repository root: pyinstaller packaging/cody.spec --noconfirm
from pathlib import Path

ROOT = Path(SPECPATH).parent
ICON = str(ROOT / "packaging" / "cody.ico")

a = Analysis(
    [str(ROOT / "packaging" / "entry.py")],
    pathex=[str(ROOT)],
    datas=[(str(ROOT / "web"), "web"), (str(ROOT / "LICENSE"), "."),
           (str(ROOT / "cody" / "pointer3d.dat"), "cody"),             # the mini Cody's picture (cody/sprite3d.py)
           (str(ROOT / "cody" / "VarelaRound.ttf"), "cody")],          # and its bubble's font (cody/bubble.py)
    # cody.overlay and tkinter: the mini Cody runs as `cody-cli.exe --overlay`, which nothing imports by name
    hiddenimports=["pystray._win32", "cody.tray", "cody.channel", "cody.server", "cody.hooks", "cody.launcher",
                   "cody.overlay", "tkinter", "tkinter.font"],
    excludes=["numpy", "unittest", "pydoc", "test"],
    noarchive=False,
)
pyz = PYZ(a.pure)
app = EXE(pyz, a.scripts, [], exclude_binaries=True, name="Cody", console=False, icon=ICON, upx=False)
cli = EXE(pyz, a.scripts, [], exclude_binaries=True, name="cody-cli", console=True, icon=ICON, upx=False)
COLLECT(app, cli, a.binaries, a.datas, name="Cody", upx=False)
