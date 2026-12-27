#!/usr/bin/env python3
"""
Scaffold a new pixel-loop pixel-art 3D project from starter/.

Usage:
  python3 scripts/new-project.py <dest-folder> [--title "My Scene"] [--pixel-height 128]
"""
import argparse, os, shutil, sys

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("dest", help="Destination folder to create")
    ap.add_argument("--title", default="Carried Away — Pixel 3D", help="HTML page title")
    ap.add_argument("--pixel-height", type=int, default=128, help="Internal pixel grid height (default: 128)")
    args = ap.parse_args()

    skill_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    starter = os.path.join(skill_root, "starter")
    dest = os.path.abspath(args.dest)

    if os.path.exists(dest):
        print(f"Error: destination already exists: {dest}", file=sys.stderr)
        sys.exit(1)

    shutil.copytree(starter, dest)

    index_path = os.path.join(dest, "index.html")
    with open(index_path, "r", encoding="utf-8") as f:
        html = f.read()
    html = html.replace("<title>Carried Away — Pixel 3D</title>", f"<title>{args.title}</title>")
    with open(index_path, "w", encoding="utf-8") as f:
        f.write(html)

    if args.pixel_height != 128:
        main_path = os.path.join(dest, "src", "main.js")
        with open(main_path, "r", encoding="utf-8") as f:
            js = f.read()
        js = js.replace("const PIXEL_HEIGHT = 128;", f"const PIXEL_HEIGHT = {args.pixel_height};")
        with open(main_path, "w", encoding="utf-8") as f:
            f.write(js)

    print(f"Created project at {dest}")
    print(f"Run: cd {args.dest} && python3 -m http.server 8080")

if __name__ == "__main__":
    main()
