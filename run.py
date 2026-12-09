#!/usr/bin/env python3
"""Start the CareerBoost website.

Usage:
    python run.py            # dev server with hot reload
    python run.py --prod     # build, then serve the production bundle
    python run.py --port 4000
"""

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def npm_command() -> str:
    return shutil.which("npm") or "npm"


def run(command: list[str]) -> None:
    try:
        subprocess.run(command, cwd=ROOT, check=True)
    except FileNotFoundError:
        sys.exit(f"'{command[0]}' was not found. Is Node.js installed?")
    except KeyboardInterrupt:
        pass
    except subprocess.CalledProcessError as error:
        sys.exit(error.returncode)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the CareerBoost website")
    parser.add_argument("--prod", action="store_true", help="build and serve the production bundle")
    parser.add_argument("--port", default="3000", help="port to listen on (default: 3000)")
    args = parser.parse_args()

    npm = npm_command()

    if not (ROOT / "node_modules").exists():
        print("Installing dependencies…")
        run([npm, "install"])

    if args.prod:
        run([npm, "run", "build"])
        run([npm, "run", "start", "--", "--port", args.port])
    else:
        run([npm, "run", "dev", "--", "--port", args.port])


if __name__ == "__main__":
    main()
