"""Build and test the static Play It Right! release with Python and Node.js."""

from pathlib import Path
from shutil import copyfile
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "dist" / "play-it-right.zip"

# Only public site assets belong in a release. Include third-party notices
# even when the app doesn't load them directly.
ASSETS = (
    "index.html", "style.css", "staff.svg", "favicon.ico", "favicon.png",
    "LICENSE", "js/vexflow.LICENSE", "sounds/CREDITS.md",
    "sounds/cello/_readme_and_license.txt",
    "js/analyzer.js", "js/audio.js", "js/instruments.js", "js/playback.js",
    "js/random-measures.js", "js/recording.js", "js/sheet.js", "js/sounds.js",
    "js/vexflow.js", "js/visualization.js",
    "sounds/cello/[0-9]*__mtg__cello-*.wav",
    "sounds/guitar/[A-G][0-9].mp3",
    "sounds/piano/[A-G][0-9].mp3",
    "sounds/violin/[A-G][0-9].mp3",
)


def release_files():
    for pattern in ASSETS:
        matches = sorted(ROOT.glob(pattern))
        if not matches:
            raise FileNotFoundError(f"Missing release asset: {pattern}")
        for path in matches:
            if not path.is_file() or path.resolve() != path or not path.stat().st_size:
                raise ValueError(f"Invalid release asset: {path}")
            yield path


def package():
    OUTPUT.parent.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=OUTPUT.parent) as temp:
        archive = Path(temp) / OUTPUT.name
        with ZipFile(archive, "w") as bundle:
            for path in release_files():
                # Explicit metadata keeps builds independent of local timestamps.
                entry = ZipInfo(path.relative_to(ROOT).as_posix())
                entry.create_system = 3
                entry.external_attr = 0o100644 << 16
                bundle.writestr(entry, path.read_bytes(), compress_type=ZIP_DEFLATED)

        # The suite resolves scripts and audio relative to its own location.
        # Run it against the actual distribution, without shipping the tests.
        site = Path(temp) / "site"
        with ZipFile(archive) as bundle:
            bundle.extractall(site)
        test = Path("tests/practice.test.cjs")
        (site / test.parent).mkdir()
        copyfile(ROOT / test, site / test)
        run(["node", "--test", str(test)], cwd=site, check=True)
        archive.replace(OUTPUT)
    print(f"Built {OUTPUT} ({OUTPUT.stat().st_size:,} bytes)")


if __name__ == "__main__":
    package()
