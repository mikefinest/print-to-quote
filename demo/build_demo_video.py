#!/usr/bin/env python3
"""
Print-to-Quote — 1080p Animated Sales Demo Video Builder (90-110s)
Combines real live-app screenshots, crisp motion-graphics data slides,
and expressive ElevenLabs voiceover (strictly no robotic default TTS).

Usage:
  1. Add ELEVENLABS_API_KEY=your_key to .env in the repo root.
  2. Run: ./.venv/bin/python demo/build_demo_video.py
"""

import asyncio
import json
import math
import os
import re
import subprocess
import sys
import textwrap
import urllib.error
import urllib.request
from pathlib import Path

import edge_tts
import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SCENES_PATH = ROOT / "demo" / "scenes.json"
OUT_DIR = ROOT / "demo" / "output"
TMP_DIR = ROOT / "demo" / "tmp"

WIDTH, HEIGHT = 1920, 1080
FPS = 24
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

# ElevenLabs default upbeat, natural founder-style voice ("Chris")
DEFAULT_ELEVEN_VOICE = "iP95p4xoKVk53GoZ742B"
# Free expressive Microsoft Azure Neural voice (warm, upbeat, human conversational)
DEFAULT_NEURAL_VOICE = "en-US-AndrewMultilingualNeural"


def load_dotenv(path: Path) -> dict:
    env = {}
    if not path.exists():
        return env
    for line in path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def load_font(size: int, bold: bool = False, mono: bool = False) -> ImageFont.FreeTypeFont:
    candidates = []
    if mono:
        candidates = [
            "/System/Library/Fonts/SFNSMono.ttf",
            "/System/Library/Fonts/Menlo.ttc",
        ]
    elif bold:
        candidates = [
            "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
            "/System/Library/Fonts/HelveticaNeue.ttc",
            "/System/Library/Fonts/SFNS.ttf",
        ]
    else:
        candidates = [
            "/System/Library/Fonts/SFNS.ttf",
            "/System/Library/Fonts/Supplemental/Arial.ttf",
            "/System/Library/Fonts/HelveticaNeue.ttc",
        ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                continue
    return ImageFont.load_default()


# Preload typography scale
FONT_KICKER = load_font(22, bold=True, mono=True)
FONT_H1 = load_font(68, bold=True)
FONT_H2 = load_font(50, bold=True)
FONT_STAT = load_font(86, bold=True, mono=True)
FONT_STAT_LBL = load_font(26, bold=True)
FONT_BODY = load_font(30, bold=False)
FONT_BODY_BOLD = load_font(30, bold=True)
FONT_CAPTION = load_font(26, bold=False)
FONT_CALLOUT = load_font(25, bold=True)
FONT_BADGE = load_font(42, bold=True, mono=True)
FONT_URL = load_font(34, bold=True, mono=True)


def ease_out_cubic(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return 1.0 - (1.0 - t) ** 3


def ease_in_out(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


def make_blueprint_bg() -> Image.Image:
    """Rich slate-indigo gradient background with subtle engineering grid & soft radial glows."""
    y = np.linspace(0.0, 1.0, HEIGHT)[:, None]
    x = np.linspace(0.0, 1.0, WIDTH)[None, :]

    # Base deep slate-indigo gradient (#0B1224 -> #17184B -> #0F1D3D)
    r = (11 + 14 * y + 8 * x).clip(0, 255)
    g = (18 + 10 * y + 14 * x).clip(0, 255)
    b = (38 + 34 * (1.0 - np.abs(x - 0.45)) + 16 * y).clip(0, 255)

    # Subtle electric blue radial glow top-left
    d1 = np.exp(-(((x - 0.14) ** 2) / 0.08 + ((y - 0.16) ** 2) / 0.12))
    # Subtle emerald glow bottom-right
    d2 = np.exp(-(((x - 0.86) ** 2) / 0.09 + ((y - 0.84) ** 2) / 0.14))

    r = (r + 32 * d1 + 10 * d2).clip(0, 255)
    g = (g + 82 * d1 + 98 * d2).clip(0, 255)
    b = (b + 168 * d1 + 78 * d2).clip(0, 255)

    arr = np.stack([r, g, b], axis=-1).astype(np.uint8)
    img = Image.fromarray(arr, mode="RGB")

    # Crisp subtle blueprint grid overlay
    overlay = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    for gx in range(0, WIDTH, 48):
        od.line([(gx, 0), (gx, HEIGHT)], fill=(147, 197, 253, 14), width=1)
    for gy in range(0, HEIGHT, 48):
        od.line([(0, gy), (WIDTH, gy)], fill=(147, 197, 253, 14), width=1)

    return Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")


BASE_BG = make_blueprint_bg()


def draw_rounded_rect(draw: ImageDraw.ImageDraw, xy, radius: int, fill=None, outline=None, width: int = 1):
    draw.rounded_rectangle(xy, radius=radius, fill=fill, outline=outline, width=width)


def draw_chrome_bar(img: Image.Image, chapter: str, progress: float, caption_text: str):
    """Top subtle chapter pill + bottom lower-third subtitle + overall video progress line."""
    rgba = img.convert("RGBA")
    overlay = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)

    # Top-left brand badge & dynamically sized chapter pill
    cb = d.textbbox((0, 0), chapter, font=FONT_KICKER)
    pill_right = 104 + (cb[2] - cb[0]) + 32
    draw_rounded_rect(d, (56, 36, pill_right, 82), radius=23, fill=(15, 23, 42, 215), outline=(96, 165, 250, 110), width=2)
    d.ellipse((74, 51, 90, 67), fill=(16, 185, 129, 255))
    d.text((104, 46), chapter, font=FONT_KICKER, fill=(191, 219, 254, 255))

    # Top-right subtle Print-to-Quote watermark
    draw_rounded_rect(d, (WIDTH - 290, 36, WIDTH - 56, 82), radius=23, fill=(15, 23, 42, 200), outline=(52, 211, 153, 95), width=2)
    d.text((WIDTH - 262, 46), "PRINT-TO-QUOTE", font=FONT_KICKER, fill=(241, 245, 249, 255))

    # Bottom clean lower-third caption pill (wraps to max 2 lines)
    if caption_text:
        wrapped = textwrap.wrap(caption_text, width=92)[:2]
        box_h = 44 + len(wrapped) * 34
        y1 = HEIGHT - 28 - box_h
        y2 = HEIGHT - 28
        draw_rounded_rect(d, (140, y1, WIDTH - 140, y2), radius=18, fill=(10, 15, 30, 215), outline=(148, 163, 184, 70), width=1)
        cy = y1 + 18
        for line in wrapped:
            bbox = d.textbbox((0, 0), line, font=FONT_CAPTION)
            tw = bbox[2] - bbox[0]
            d.text(((WIDTH - tw) // 2, cy), line, font=FONT_CAPTION, fill=(241, 245, 249, 255))
            cy += 34

    # Bottom sleek progress bar
    d.rectangle((0, HEIGHT - 7, WIDTH, HEIGHT), fill=(15, 23, 42, 180))
    bar_w = int(WIDTH * max(0.0, min(1.0, progress)))
    if bar_w > 0:
        d.rectangle((0, HEIGHT - 7, bar_w, HEIGHT), fill=(16, 185, 129, 255))

    return Image.alpha_composite(rgba, overlay).convert("RGB")


def render_stat_hero(scene: dict, local_t: float) -> Image.Image:
    img = BASE_BG.copy().convert("RGBA")
    d = ImageDraw.Draw(img)

    # Headline entrance
    h_alpha = ease_out_cubic(local_t / 0.14)
    y_shift = int((1.0 - h_alpha) * 28)

    # Eyebrow pill
    sub = scene.get("subhead", "").upper()
    sb = d.textbbox((0, 0), sub, font=FONT_KICKER)
    sw = sb[2] - sb[0]
    draw_rounded_rect(d, ((WIDTH - sw) // 2 - 26, 148 + y_shift, (WIDTH + sw) // 2 + 26, 192 + y_shift),
                      radius=22, fill=(37, 99, 235, 65), outline=(96, 165, 250, 160), width=2)
    d.text(((WIDTH - sw) // 2, 158 + y_shift), sub, font=FONT_KICKER, fill=(147, 197, 253, 255))

    # Main headline
    hl = scene["headline"]
    hb = d.textbbox((0, 0), hl, font=FONT_H1)
    hw = hb[2] - hb[0]
    d.text(((WIDTH - hw) // 2, 224 + y_shift), hl, font=FONT_H1, fill=(255, 255, 255, 255))

    # 3 Animated Stat Cards
    accent_map = {
        "blue": ((37, 99, 235, 255), (96, 165, 250, 255)),
        "emerald": ((5, 150, 105, 255), (52, 211, 153, 255)),
        "amber": ((217, 119, 6, 255), (251, 191, 36, 255)),
    }
    card_w, card_h, gap = 500, 310, 44
    total_w = card_w * 3 + gap * 2
    start_x = (WIDTH - total_w) // 2
    base_y = 390

    for idx, stat in enumerate(scene["stats"]):
        st_p = ease_out_cubic((local_t - 0.10 - idx * 0.12) / 0.16)
        if st_p <= 0.01:
            continue
        cy = base_y + int((1.0 - st_p) * 44)
        cx = start_x + idx * (card_w + gap)
        border_col, text_col = accent_map.get(stat["accent"], ((59, 130, 246, 255), (147, 197, 253, 255)))

        draw_rounded_rect(d, (cx, cy, cx + card_w, cy + card_h), radius=24,
                          fill=(15, 23, 42, 220), outline=border_col, width=3)
        # Top glow accent bar
        draw_rounded_rect(d, (cx + 36, cy + 28, cx + 132, cy + 36), radius=4, fill=text_col)

        val = stat["value"]
        vb = d.textbbox((0, 0), val, font=FONT_STAT)
        d.text((cx + 38, cy + 78), val, font=FONT_STAT, fill=text_col)

        lbl = stat["label"]
        d.text((cx + 38, cy + 206), lbl, font=FONT_STAT_LBL, fill=(226, 232, 240, 255))

    return img.convert("RGB")


def render_problem_contrast(scene: dict, local_t: float) -> Image.Image:
    img = BASE_BG.copy().convert("RGBA")
    d = ImageDraw.Draw(img)

    hl = scene["headline"]
    hb = d.textbbox((0, 0), hl, font=FONT_H2)
    hw = hb[2] - hb[0]
    d.text(((WIDTH - hw) // 2, 136), hl, font=FONT_H2, fill=(255, 255, 255, 255))

    # Left Card (Broken status quo)
    p1 = ease_out_cubic((local_t - 0.05) / 0.16)
    ly = 248 + int((1.0 - p1) * 32)
    draw_rounded_rect(d, (130, ly, 920, ly + 560), radius=24,
                      fill=(30, 27, 55, 215), outline=(248, 113, 113, 150), width=2)
    d.text((176, ly + 42), scene["left_title"], font=load_font(34, bold=True), fill=(252, 165, 165, 255))

    by = ly + 124
    for bullet in scene["left_bullets"]:
        d.ellipse((176, by + 12, 192, by + 28), fill=(248, 113, 113, 255))
        lines = textwrap.wrap(bullet, width=36)
        for ln in lines:
            d.text((212, by), ln, font=FONT_BODY, fill=(226, 232, 240, 255))
            by += 40
        by += 32

    # Right Card (Print-to-Quote solution)
    p2 = ease_out_cubic((local_t - 0.24) / 0.16)
    if p2 > 0.01:
        ry = 248 + int((1.0 - p2) * 32)
        draw_rounded_rect(d, (980, ry, 1790, ry + 560), radius=24,
                          fill=(11, 37, 46, 230), outline=(52, 211, 153, 200), width=3)
        d.text((1026, ry + 42), scene["right_title"], font=load_font(34, bold=True), fill=(110, 231, 183, 255))
        by = ry + 124
        for bullet in scene["right_bullets"]:
            d.ellipse((1026, by + 12, 1042, by + 28), fill=(16, 185, 129, 255))
            lines = textwrap.wrap(bullet, width=36)
            for ln in lines:
                d.text((1062, by), ln, font=FONT_BODY_BOLD, fill=(255, 255, 255, 255))
                by += 40
            by += 32

    return img.convert("RGB")


def render_screenshot_motion(scene: dict, src_img: Image.Image, local_t: float) -> Image.Image:
    """Smooth Ken Burns pan/zoom of the real live app inside a clean elevated frame."""
    img = BASE_BG.copy().convert("RGBA")

    # Frame viewport dimensions
    fw, fh = 1660, 770
    fx = (WIDTH - fw) // 2
    fy = 112

    # Compute smooth zoom/pan crop on high-res source screenshot
    t_ease = ease_in_out(local_t)
    z = scene.get("zoom_start", 1.0) + (scene.get("zoom_end", 1.12) - scene.get("zoom_start", 1.0)) * t_ease
    focus_x = scene.get("focus_x", 0.5)
    focus_y = scene.get("focus_y", 0.5)

    sw, sh = src_img.size
    crop_w = int(sw / z)
    crop_h = int(crop_w * fh / fw)
    if crop_h > sh:
        crop_h = sh
        crop_w = int(crop_h * fw / fh)

    cx = int(sw * (0.5 + (focus_x - 0.5) * t_ease))
    cy = int(sh * (0.5 + (focus_y - 0.5) * t_ease))
    x0 = max(0, min(sw - crop_w, cx - crop_w // 2))
    y0 = max(0, min(sh - crop_h, cy - crop_h // 2))

    cropped = src_img.crop((x0, y0, x0 + crop_w, y0 + crop_h)).resize((fw, fh), Image.Resampling.BILINEAR)

    # Rounded mask for sleek app card
    mask = Image.new("L", (fw, fh), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, fw, fh), radius=20, fill=255)

    # Soft glow border behind screenshot
    d = ImageDraw.Draw(img)
    draw_rounded_rect(d, (fx - 4, fy - 4, fx + fw + 4, fy + fh + 4), radius=24,
                      fill=(15, 23, 42, 240), outline=(96, 165, 250, 180), width=3)

    img.paste(cropped.convert("RGBA"), (fx, fy), mask)

    # Floating callout pill
    callout = scene.get("callout")
    if callout:
        cp = ease_out_cubic((local_t - 0.08) / 0.14)
        if cp > 0.02:
            cb = d.textbbox((0, 0), callout, font=FONT_CALLOUT)
            cw = cb[2] - cb[0] + 56
            cx0 = (WIDTH - cw) // 2
            cy0 = fy + fh - 68 + int((1.0 - cp) * 18)
            draw_rounded_rect(d, (cx0, cy0, cx0 + cw, cy0 + 50), radius=25,
                              fill=(15, 23, 42, 235), outline=(52, 211, 153, 220), width=2)
            d.text((cx0 + 28, cy0 + 11), callout, font=FONT_CALLOUT, fill=(110, 231, 183, 255))

    return img.convert("RGB")


def render_pdf_showcase(scene: dict, pdf_img: Image.Image, local_t: float) -> Image.Image:
    img = BASE_BG.copy().convert("RGBA")
    d = ImageDraw.Draw(img)

    # Left: Real rendered PDF Quote sliding cleanly into frame
    p = ease_out_cubic(local_t / 0.22)
    target_h = 770
    target_w = int(pdf_img.width * (target_h / pdf_img.height))
    resized = pdf_img.resize((target_w, target_h), Image.Resampling.LANCZOS)

    px = 210 + int((1.0 - p) * -40)
    py = 114 + int(math.sin(local_t * math.pi) * -6)

    draw_rounded_rect(d, (px - 6, py - 6, px + target_w + 6, py + target_h + 6), radius=14,
                      fill=(15, 23, 42, 200), outline=(52, 211, 153, 200), width=3)
    img.paste(resized.convert("RGBA"), (px, py))

    # Right: Crisp checklist callouts
    rx = px + target_w + 88
    d.text((rx, 176), scene["headline"], font=FONT_H2, fill=(255, 255, 255, 255))
    draw_rounded_rect(d, (rx, 250, rx + 140, 258), radius=4, fill=(16, 185, 129, 255))

    by = 304
    for idx, item in enumerate(scene["bullets"]):
        bp = ease_out_cubic((local_t - 0.10 - idx * 0.12) / 0.16)
        if bp <= 0.01:
            continue
        bx = rx + int((1.0 - bp) * 24)
        draw_rounded_rect(d, (bx, by, bx + 780, by + 84), radius=16,
                          fill=(15, 23, 42, 215), outline=(96, 165, 250, 100), width=2)
        d.ellipse((bx + 24, by + 28, bx + 52, by + 56), fill=(16, 185, 129, 255))
        d.text((bx + 70, by + 24), item, font=FONT_BODY_BOLD, fill=(241, 245, 249, 255))
        by += 108

    return img.convert("RGB")


def render_cta_close(scene: dict, local_t: float) -> Image.Image:
    img = BASE_BG.copy().convert("RGBA")
    d = ImageDraw.Draw(img)

    p = ease_out_cubic(local_t / 0.18)
    dy = int((1.0 - p) * 28)

    # Big Title
    hl = scene["headline"]
    hb = d.textbbox((0, 0), hl, font=load_font(84, bold=True))
    hw = hb[2] - hb[0]
    d.text(((WIDTH - hw) // 2, 185 + dy), hl, font=load_font(84, bold=True), fill=(255, 255, 255, 255))

    # Price Pill ($100 - $150 / month)
    pb_txt = scene["price_badge"]
    pb = d.textbbox((0, 0), pb_txt, font=FONT_BADGE)
    pw = pb[2] - pb[0] + 84
    px0 = (WIDTH - pw) // 2
    draw_rounded_rect(d, (px0, 326 + dy, px0 + pw, 412 + dy), radius=43,
                      fill=(5, 150, 105, 255), outline=(110, 231, 183, 255), width=3)
    d.text((px0 + 42, 344 + dy), pb_txt, font=FONT_BADGE, fill=(255, 255, 255, 255))

    # Subhead
    sub = scene["subhead"]
    sb = d.textbbox((0, 0), sub, font=load_font(34, bold=False))
    sw = sb[2] - sb[0]
    d.text(((WIDTH - sw) // 2, 464 + dy), sub, font=load_font(34, bold=False), fill=(203, 213, 225, 255))

    # Live Shareable URL Pill
    url_txt = f"Try it live:  {scene['url']}"
    ub = d.textbbox((0, 0), url_txt, font=FONT_URL)
    uw = ub[2] - ub[0] + 88
    ux0 = (WIDTH - uw) // 2
    draw_rounded_rect(d, (ux0, 586 + dy, ux0 + uw, 670 + dy), radius=20,
                      fill=(15, 23, 42, 235), outline=(59, 130, 246, 235), width=3)
    d.text((ux0 + 44, 608 + dy), url_txt, font=FONT_URL, fill=(147, 197, 253, 255))

    return img.convert("RGB")


def measure_audio_duration(audio_path: Path) -> float:
    proc = subprocess.run([FFMPEG, "-i", str(audio_path)], capture_output=True, text=True)
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", proc.stderr)
    if not m:
        return 12.0
    return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))


def generate_elevenlabs_audio(text: str, out_mp3: Path, api_key: str, voice_id: str) -> float:
    """Call ElevenLabs expressive TTS API and return exact clip duration in seconds."""
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
    payload = json.dumps({
        "text": text,
        "model_id": "eleven_turbo_v2_5",
        "voice_settings": {
            "stability": 0.42,
            "similarity_boost": 0.78,
            "style": 0.35,
            "use_speaker_boost": True,
        },
    }).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        out_mp3.write_bytes(resp.read())

    return measure_audio_duration(out_mp3)


def generate_edge_neural_audio(text: str, out_mp3: Path, voice_name: str = DEFAULT_NEURAL_VOICE) -> float:
    """Generate warm, upbeat expressive neural narration via Microsoft Azure Neural TTS (zero API key)."""
    import time
    clean_text = text.replace("—", ", ").replace("–", " to ")

    async def _synth():
        comm = edge_tts.Communicate(text=clean_text, voice=voice_name, rate="-3%")
        await comm.save(str(out_mp3))

    last_err = None
    for attempt in range(4):
        try:
            asyncio.run(_synth())
            if out_mp3.exists() and out_mp3.stat().st_size > 1000:
                return measure_audio_duration(out_mp3)
        except Exception as err:
            last_err = err
            time.sleep(1.2 * (attempt + 1))
    raise RuntimeError(f"Neural TTS failed after retries: {last_err}")


def concat_scene_audio(audio_items: list, out_wav: Path, pause_sec: float = 0.35):
    """Concatenate per-scene MP3s with clean natural breathing pauses."""
    filter_parts = []
    inputs = []
    for idx, (mp3_path, _) in enumerate(audio_items):
        inputs.extend(["-i", str(mp3_path)])
        filter_parts.append(f"[{idx}:a]apad=pad_dur={pause_sec}[a{idx}]")
    concat_in = "".join(f"[a{i}]" for i in range(len(audio_items)))
    filter_complex = ";".join(filter_parts) + f";{concat_in}concat=n={len(audio_items)}:v=0:a=1[out]"

    cmd = [
        FFMPEG, "-y", *inputs,
        "-filter_complex", filter_complex,
        "-map", "[out]",
        "-ar", "44100", "-ac", "2",
        str(out_wav),
    ]
    subprocess.run(cmd, check=True, capture_output=True)


def timed_subtitle_chunk(narration: str, local_t: float) -> str:
    """Split longer narrations into balanced 2-line caption beats synced across the scene."""
    words = narration.split()
    if len(words) <= 22:
        return narration
    # Split cleanly at sentence boundary near middle, or word midpoint
    mid = len(words) // 2
    best_split = mid
    for idx in range(max(4, mid - 6), min(len(words) - 4, mid + 7)):
        if words[idx - 1].endswith((".", "—", "!", "?", ":")):
            best_split = idx
            break
    part1 = " ".join(words[:best_split])
    part2 = " ".join(words[best_split:])
    split_t = best_split / len(words)
    return part1 if local_t < split_t else part2


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    TMP_DIR.mkdir(parents=True, exist_ok=True)

    dotenv = load_dotenv(ROOT / ".env")
    raw_eleven = (os.environ.get("ELEVENLABS_API_KEY") or dotenv.get("ELEVENLABS_API_KEY", "")).strip()
    has_real_eleven = bool(raw_eleven) and raw_eleven != "sk_your_actual_key_here" and len(raw_eleven) >= 28
    voice_id = os.environ.get("ELEVENLABS_VOICE_ID") or dotenv.get("ELEVENLABS_VOICE_ID") or DEFAULT_ELEVEN_VOICE

    scenes = json.loads(SCENES_PATH.read_text())

    # Expressive Voiceover Pass (ElevenLabs if real key present, else free Microsoft Neural Voice)
    pause_sec = 0.40
    audio_items = []
    if has_real_eleven:
        print(f"[Voiceover] Generating expressive ElevenLabs narration (voice={voice_id})...")
        for s in scenes:
            mp3 = TMP_DIR / f"{s['id']}.mp3"
            dur = generate_elevenlabs_audio(s["narration"], mp3, raw_eleven, voice_id)
            s["duration_sec"] = round(dur + pause_sec, 2)
            audio_items.append((mp3, dur))
            print(f"  - {s['id']}: {dur:.2f}s spoken")
    else:
        import time
        print(f"[Voiceover] Generating expressive neural narration ({DEFAULT_NEURAL_VOICE})...")
        for s in scenes:
            mp3 = TMP_DIR / f"{s['id']}.mp3"
            dur = generate_edge_neural_audio(s["narration"], mp3, DEFAULT_NEURAL_VOICE)
            s["duration_sec"] = round(dur + pause_sec, 2)
            audio_items.append((mp3, dur))
            print(f"  - {s['id']}: {dur:.2f}s spoken", flush=True)
            time.sleep(0.6)

    master_audio = TMP_DIR / "master_voiceover.wav"
    concat_scene_audio(audio_items, master_audio, pause_sec=pause_sec)
    output_mp4 = OUT_DIR / "print-to-quote-demo.mp4"

    total_sec = sum(s["duration_sec"] for s in scenes)
    print(f"[Video] Total runtime: {total_sec:.1f}s ({len(scenes)} scenes @ {WIDTH}x{HEIGHT} {FPS}fps)")

    # Preload screenshot assets
    loaded_images = {}
    for s in scenes:
        if "image" in s:
            img_path = ROOT / s["image"]
            loaded_images[s["id"]] = Image.open(img_path).convert("RGB")

    # Start ffmpeg encoder process
    ffmpeg_cmd = [
        FFMPEG, "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-s", f"{WIDTH}x{HEIGHT}",
        "-pix_fmt", "rgb24",
        "-r", str(FPS),
        "-i", "-",
    ]
    if master_audio:
        ffmpeg_cmd.extend(["-i", str(master_audio), "-c:a", "aac", "-b:a", "192k", "-shortest"])
    ffmpeg_cmd.extend([
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "19",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        str(output_mp4),
    ])

    proc = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)

    elapsed_frames = 0
    total_frames = sum(max(1, int(round(s["duration_sec"] * FPS))) for s in scenes)
    preview_targets = {0, 3, 5, 6}

    for s_idx, s in enumerate(scenes):
        n_frames = max(1, int(round(s["duration_sec"] * FPS)))
        for f in range(n_frames):
            local_t = f / max(1, n_frames - 1)
            global_p = elapsed_frames / max(1, total_frames - 1)

            stype = s["type"]
            if stype == "stat_hero":
                frame = render_stat_hero(s, local_t)
            elif stype == "problem_contrast":
                frame = render_problem_contrast(s, local_t)
            elif stype == "screenshot_motion":
                frame = render_screenshot_motion(s, loaded_images[s["id"]], local_t)
            elif stype == "pdf_showcase":
                frame = render_pdf_showcase(s, loaded_images[s["id"]], local_t)
            else:
                frame = render_cta_close(s, local_t)

            frame = draw_chrome_bar(frame, s["chapter"], global_p, timed_subtitle_chunk(s["narration"], local_t))

            # Subtle fade in/out at scene boundaries (first & last 6 frames)
            if f < 6:
                alpha = f / 6.0
                frame = Image.blend(BASE_BG, frame, alpha)
            elif f > n_frames - 7:
                alpha = (n_frames - 1 - f) / 6.0
                frame = Image.blend(BASE_BG, frame, max(0.0, alpha))

            # Save representative keyframe thumbnails for visual QA
            if s_idx in preview_targets and f == int(n_frames * 0.65):
                frame.resize((1280, 720), Image.Resampling.LANCZOS).save(
                    OUT_DIR / f"preview_{s['id']}.png"
                )

            proc.stdin.write(frame.tobytes())
            elapsed_frames += 1

        print(f"  ✓ Rendered {s['id']} ({s['duration_sec']:.1f}s)")

    proc.stdin.close()
    stderr_out = proc.stderr.read().decode("utf-8", errors="ignore")
    ret = proc.wait()
    if ret != 0:
        print("FFMPEG ERROR:", stderr_out[-1200:], file=sys.stderr)
        sys.exit(ret)

    size_mb = output_mp4.stat().st_size / (1024 * 1024)
    print(f"[DONE] Saved {output_mp4} ({size_mb:.2f} MB, {total_sec:.1f}s)")


if __name__ == "__main__":
    main()
