"""Prepare Hochwald source clips for the website.

Place originals in hochwald/_quellen/ and name them nebel-source.* and
einbau-source.* (mp4, mov or webm). Existing outputs are never overwritten.

Run:
    py tools/prep_video.py --dry-run
    py tools/prep_video.py
    py tools/prep_video.py --only nebel
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from datetime import datetime
from pathlib import Path

SRC = Path("hochwald/_quellen")
OUT = Path("hochwald/media")
LOG = SRC / "prep_video.log"

# Trim settings are deliberately explicit. Adjust only after viewing the source.
CLIPS = {
    "nebel": {"source": "nebel-source", "start": "0", "duration": "18"},
    "einbau": {"source": "einbau-source", "start": "0", "duration": "20"},
}
TIERS = {
    "1080": {"height": 1080, "webm_crf": 33, "mp4_crf": 25},
    "720": {"height": 720, "webm_crf": 35, "mp4_crf": 27},
}
EXTENSIONS = (".mp4", ".mov", ".webm", ".m4v")


def run(cmd: list[str], dry: bool) -> None:
    printable = subprocess.list2cmdline(cmd)
    print(printable)
    if not dry:
        subprocess.run(cmd, check=True)


def probe(path: Path) -> dict:
    raw = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries",
        "format=duration,size:stream=codec_name,width,height,r_frame_rate",
        "-of", "json", str(path),
    ], text=True)
    return json.loads(raw)


def find_source(stem: str) -> Path | None:
    for ext in EXTENSIONS:
        candidate = SRC / f"{stem}{ext}"
        if candidate.is_file():
            return candidate
    return None


def outputs_for(stem: str) -> list[Path]:
    result = []
    for tier in TIERS:
        result.extend([OUT / f"{stem}-{tier}.webm", OUT / f"{stem}-{tier}.mp4"])
    result.append(OUT / f"{stem}-poster.webp")
    return result


def prepare(name: str, dry: bool) -> str:
    cfg = CLIPS[name]
    source = find_source(cfg["source"])
    if source is None:
        return f"skip {name}: no source named {cfg['source']}+{'/'.join(EXTENSIONS)}"

    outputs = outputs_for(name)
    existing = [p for p in outputs if p.exists()]
    if existing:
        return f"skip {name}: outputs exist ({', '.join(p.name for p in existing)})"

    info = probe(source)
    print(f"\n{name}: {source}\n{json.dumps(info, indent=2)}")
    common = [
        "ffmpeg", "-hide_banner", "-loglevel", "warning", "-y" if dry else "-n",
        "-ss", cfg["start"], "-i", str(source), "-t", cfg["duration"],
        "-an", "-sn", "-dn", "-map_metadata", "-1",
    ]
    # -n makes a real run fail rather than overwrite. A dry run only prints.
    for tier, settings in TIERS.items():
        scale = f"scale=-2:{settings['height']}:flags=lanczos"
        stem = f"{name}-{tier}"
        run(common + [
            "-vf", scale, "-c:v", "libvpx-vp9", "-crf", str(settings["webm_crf"]),
            "-b:v", "0", "-row-mt", "1", "-deadline", "good", "-cpu-used", "2",
            "-pix_fmt", "yuv420p", str(OUT / f"{stem}.webm"),
        ], dry)
        run(common + [
            "-vf", scale, "-c:v", "libx264", "-preset", "slow",
            "-crf", str(settings["mp4_crf"]), "-pix_fmt", "yuv420p",
            "-movflags", "+faststart", str(OUT / f"{stem}.mp4"),
        ], dry)

    run(common + [
        "-frames:v", "1", "-vf", "scale=-2:1080:flags=lanczos",
        "-c:v", "libwebp", "-quality", "82", str(OUT / f"{name}-poster.webp"),
    ], dry)
    return f"done {name}"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--only", choices=sorted(CLIPS))
    args = parser.parse_args()

    if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        print("ffmpeg and ffprobe are required. Nothing was changed.", file=sys.stderr)
        return 1
    if not SRC.is_dir():
        print(f"Missing source folder: {SRC}", file=sys.stderr)
        return 1
    OUT.mkdir(parents=True, exist_ok=True)

    names = [args.only] if args.only else list(CLIPS)
    results = []
    for name in names:
        try:
            results.append(prepare(name, args.dry_run))
        except subprocess.CalledProcessError as exc:
            results.append(f"fail {name}: ffmpeg exited {exc.returncode}")
            break

    report = "\n".join(results)
    print("\n" + report)
    if not args.dry_run:
        with LOG.open("a", encoding="utf-8") as handle:
            handle.write(f"\n[{datetime.now().isoformat(timespec='seconds')}]\n{report}\n")
    return 1 if any(r.startswith("fail") for r in results) else 0


if __name__ == "__main__":
    raise SystemExit(main())
