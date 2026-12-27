#!/usr/bin/env python3
"""
Render a pixel-loop project in headless Chrome at specified timestamps,
fail on console/page errors, and optionally generate side-by-side comparisons
against reference frames.

Usage:
  python3 scripts/screenshot.py <project-dir> --out <out-dir> --times "0.0,1.5,3.75,5.5,7.25,8.0,9.0,10.75,12.0"
  python3 scripts/screenshot.py <project-dir> --out <out-dir> --compare-dir /workspace/carried-away-frames
"""
import argparse, functools, http.server, os, socketserver, sys, threading
from PIL import Image, ImageDraw

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

def start_server(folder):
    handler = functools.partial(QuietHandler, directory=folder)
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port

DEFAULT_SHOTS = [
    ("01_opening", 0.00, "f_001.jpg"),
    ("02_walking", 1.50, "f_007.jpg"),
    ("03_shedding", 3.75, "f_016.jpg"),
    ("04_vortex", 5.50, "f_023.jpg"),
    ("05_burst", 7.25, "f_030.jpg"),
    ("06_sphere", 8.00, "f_033.jpg"),
    ("07_trail", 9.00, "f_037.jpg"),
    ("08_reform", 10.75, "f_044.jpg"),
    ("09_restored", 12.00, "f_049.jpg"),
]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("folder", help="Project folder containing index.html")
    ap.add_argument("--out", default="shots", help="Output directory for screenshots")
    ap.add_argument("--times", default="", help="Comma-separated timestamps in seconds (optional)")
    ap.add_argument("--compare-dir", default="", help="Directory with f_001.jpg..f_128.jpg for side-by-side comparisons")
    ap.add_argument("--width", type=int, default=640)
    ap.add_argument("--height", type=int, default=379)
    args = ap.parse_args()

    os.makedirs(args.out, exist_ok=True)
    httpd, port = start_server(os.path.abspath(args.folder))

    if args.times:
        shots = []
        for idx, tok in enumerate(args.times.split(","), 1):
            ts = float(tok.strip())
            fn = f"f_{int(round(ts * 4)) + 1:03d}.jpg"
            shots.append((f"{idx:02d}_t{ts:.2f}s", ts, fn))
    else:
        shots = DEFAULT_SHOTS

    from playwright.sync_api import sync_playwright
    errors = []

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            headless=True,
            args=[
                "--use-gl=angle",
                "--use-angle=swiftshader",
                "--enable-webgl",
                "--ignore-gpu-blocklist",
                "--no-sandbox",
            ],
        )
        page = browser.new_page(viewport={"width": args.width, "height": args.height})
        page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))

        page.goto(f"http://127.0.0.1:{port}/index.html?t=0", wait_until="networkidle")
        page.wait_for_function("() => Boolean(window.CARRIED_AWAY)", timeout=15000)

        rendered_paths = []
        for label, ts, ref_name in shots:
            page.evaluate("(t) => window.CARRIED_AWAY.setTime(t)", ts)
            page.wait_for_timeout(60)
            out_png = os.path.join(args.out, f"{label}.png")
            page.screenshot(path=out_png)
            rendered_paths.append((label, ts, ref_name, out_png))
            print(f"captured {label} at t={ts:.2f}s -> {out_png}")

        browser.close()

    httpd.shutdown()

    if errors:
        print("ERRORS DETECTED:", file=sys.stderr)
        for e in errors:
            print(" ", e, file=sys.stderr)
        sys.exit(1)

    if args.compare_dir:
        grid_imgs = []
        for label, ts, ref_name, out_png in rendered_paths:
            ref_path = os.path.join(args.compare_dir, ref_name)
            if not os.path.exists(ref_path):
                continue
            ref_im = Image.open(ref_path).convert("RGB").resize((args.width, args.height), Image.NEAREST)
            rec_im = Image.open(out_png).convert("RGB").resize((args.width, args.height), Image.NEAREST)
            pair = Image.new("RGB", (args.width * 2 + 8, args.height + 28), (240, 240, 240))
            pair.paste(ref_im, (0, 28))
            pair.paste(rec_im, (args.width + 8, 28))
            draw = ImageDraw.Draw(pair)
            draw.text((8, 7), f"SOURCE ({ref_name}, t={ts:.2f}s)", fill=(40, 40, 40))
            draw.text((args.width + 16, 7), f"RECREATION ({label}, t={ts:.2f}s)", fill=(40, 40, 40))
            cmp_path = os.path.join(args.out, f"compare_{label}.png")
            pair.save(cmp_path)
            grid_imgs.append(pair)
            print(f"compared -> {cmp_path}")

        if grid_imgs:
            # Also save a vertical contact sheet of all comparisons
            w, h = grid_imgs[0].size
            sheet = Image.new("RGB", (w, h * len(grid_imgs)), (230, 230, 230))
            for idx, im in enumerate(grid_imgs):
                sheet.paste(im, (0, idx * h))
            sheet_path = os.path.join(args.out, "compare_all.png")
            sheet.save(sheet_path)
            print(f"saved sheet -> {sheet_path}")

if __name__ == "__main__":
    main()
