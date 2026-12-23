"""Rebuild the paper in an empty directory and check the published PDF."""
import argparse
import hashlib
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("mode", choices=("check", "update"))
args = parser.parse_args()
with tempfile.TemporaryDirectory() as directory:
    root = Path(directory)
    shutil.copy("main.tex", root)
    if Path("reader-annotations.tex").exists():
        shutil.copy("reader-annotations.tex", root)
    for _ in range(3):
        subprocess.run(["pdflatex", "-halt-on-error", "-interaction=nonstopmode",
                        "main.tex"], cwd=root, check=True)
    log = (root / "main.log").read_text(errors="replace")
    issues = re.findall(r"^.*(?:Warning:|Overfull|Underfull|Missing character:).*$",
                        log, re.MULTILINE)
    if issues:
        raise SystemExit("\n".join(issues))
    pdf = (root / "main.pdf").read_bytes()
    if args.mode == "update":
        Path("main.pdf").write_bytes(pdf)
    elif Path("main.pdf").read_bytes() != pdf:
        raise SystemExit("The rebuilt PDF differs from main.pdf")
    print("main.pdf SHA-256", hashlib.sha256(pdf).hexdigest())
