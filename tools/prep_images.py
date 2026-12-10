"""Batch-convert source photos to responsive WebP (sRGB). Never overwrites.

Run:  py tools/prep_images.py --dry-run     (list only)
      py tools/prep_images.py               (convert)
"""
import argparse
import sys
from pathlib import Path
from PIL import Image, ImageCms

# ---- editable settings ----
SRC = Path("hochwald/_quellen")
OUT = Path("hochwald/bilder")
WIDTHS = [800, 1600, 2400]
QUALITY = 78
# ---------------------------


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    ok = fail = skip = 0
    for src in sorted(SRC.glob("*.jpg")):
        try:
            im = Image.open(src)
            icc = im.info.get("icc_profile")
            if icc:  # convert to sRGB if a different profile is embedded
                import io
                prof = ImageCms.ImageCmsProfile(io.BytesIO(icc))
                im = ImageCms.profileToProfile(im.convert("RGB"), prof, ImageCms.createProfile("sRGB"))
            im = im.convert("RGB")
            for w in WIDTHS:
                if w > im.width:  # never upscale
                    continue
                dst = OUT / f"{src.stem}-{w}w.webp"
                if dst.exists():
                    print(f"SKIP (exists) {dst}"); skip += 1; continue
                print(f"{src} -> {dst}")
                if a.dry_run:
                    continue
                OUT.mkdir(parents=True, exist_ok=True)
                h = round(im.height * w / im.width)
                im.resize((w, h), Image.LANCZOS).save(dst, "WEBP", quality=QUALITY, method=6)
                print(f"  ok {dst.stat().st_size // 1024} KB  {w}x{h}"); ok += 1
        except Exception as e:
            print(f"FAIL {src}: {e}"); fail += 1
    print(f"done ok={ok} skipped={skip} failed={fail}")
    sys.exit(1 if fail else 0)


main()
