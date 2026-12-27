#!/usr/bin/env python3
"""
Programmatic 9:16 (1080x1920) Video Pipeline — Robert Design Studio
Renders weekly batch of AI workflow automation shorts (H.264 + AAC)
Strictly obeys cross-platform 9:16 safe zones and official brand palette:
  Emerald Noir #14261E · Onyx Ink #141514 · Antique Gold #9B7844 · Stone Oyster #BDB4A8
"""
import os, json, math, time, array, multiprocessing
from PIL import Image, ImageDraw, ImageFont
import av

W, H = 1080, 1920
FPS = 24
SR = 24000  # 24 kHz AAC audio (clean, fast synthesis)

BASE_DIR = "/home/antigravity/output/semana_actual"
LOGO_PATH = "/home/antigravity/treborzenemij7/robert-design-studio/assets/brand/isotipo-robert-3d-transparente.png"

FONT_SANS_B = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
FONT_SANS_R = "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"
FONT_SERIF_I = "/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf"
FONT_MONO_B = "/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf"
FONT_MONO_R = "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf"

# Official palette RGB tuples
C_EMERALD = (20, 38, 30)      # #14261E
C_EMERALD_MID = (31, 61, 49)  # #1F3D31
C_EMERALD_LIT = (127, 175, 152)  # #7FAF98
C_ONYX = (20, 21, 20)         # #141514
C_GOLD = (155, 120, 68)       # #9B7844
C_GOLD_HI = (201, 166, 107)   # #C9A66B
C_GOLD_LO = (110, 85, 48)     # #6E5530
C_STONE = (189, 180, 168)     # #BDB4A8
C_BONE = (230, 224, 214)      # #E6E0D6
C_RED_MUTED = (196, 114, 104)

# Safe zone layout constants (1080x1920)
SX0, SX1 = 92, 916   # x: 92..916 (leaves 164px right rail for TikTok/Reels/Shorts UI)
SW = SX1 - SX0       # 824px safe width
SY_TOP = 240
SY_CAP = 1350        # caption band 1350..1495 (well above bottom UI)


def clamp(v, lo=0.0, hi=1.0):
    return lo if v < lo else hi if v > hi else v


def ease_out(t):
    t = clamp(t)
    return 1.0 - (1.0 - t) ** 3


def ease_io(t):
    t = clamp(t)
    return t * t * (3.0 - 2.0 * t)


def lerp_c(c1, c2, f):
    f = clamp(f)
    return (
        int(c1[0] + (c2[0] - c1[0]) * f),
        int(c1[1] + (c2[1] - c1[1]) * f),
        int(c1[2] + (c2[2] - c1[2]) * f),
    )


def load_fonts():
    return {
        "mono_xs": ImageFont.truetype(FONT_MONO_B, 22),
        "mono_sm": ImageFont.truetype(FONT_MONO_B, 26),
        "mono_md": ImageFont.truetype(FONT_MONO_B, 34),
        "mono_lg": ImageFont.truetype(FONT_MONO_B, 52),
        "stat_xl": ImageFont.truetype(FONT_MONO_B, 142),
        "stat_lg": ImageFont.truetype(FONT_MONO_B, 118),
        "h1": ImageFont.truetype(FONT_SANS_B, 78),
        "h1_it": ImageFont.truetype(FONT_SERIF_I, 84),
        "h2": ImageFont.truetype(FONT_SANS_B, 54),
        "h3": ImageFont.truetype(FONT_SANS_B, 36),
        "body": ImageFont.truetype(FONT_SANS_R, 32),
        "body_sm": ImageFont.truetype(FONT_SANS_R, 27),
        "cap": ImageFont.truetype(FONT_SANS_B, 33),
        "pill": ImageFont.truetype(FONT_MONO_B, 24),
    }


def wrap_text(draw, text, font, max_w):
    words = text.split()
    lines, cur = [], ""
    for w in words:
        test = f"{cur} {w}".strip()
        if draw.textlength(test, font=font) <= max_w:
            cur = test
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def make_backdrop(logo_sm):
    """Pre-bake the institutional Onyx Ink + Emerald Noir gradient + subtle dot grid."""
    img = Image.new("RGB", (W, H), C_ONYX)
    # Full-height radial gradients (never clip vertically!)
    rg = Image.radial_gradient("L").resize((H * 2, H * 2))
    em_layer = Image.new("RGB", (W, H), C_EMERALD)
    mask1 = rg.crop((int(H * 0.72), int(H * 0.68), int(H * 0.72 + W), int(H * 0.68 + H)))
    mask1 = mask1.point(lambda v: int(max(0, 230 - v * 1.15)))
    img = Image.composite(em_layer, img, mask1)

    gold_layer = Image.new("RGB", (W, H), (44, 34, 21))
    mask2 = rg.crop((int(H * 0.35), int(H * 0.18), int(H * 0.35 + W), int(H * 0.18 + H)))
    mask2 = mask2.point(lambda v: int(max(0, 115 - v * 0.85)))
    img = Image.composite(gold_layer, img, mask2)

    d = ImageDraw.Draw(img)
    # Subtle architectural dot grid inside canvas
    for gy in range(180, 1740, 64):
        for gx in range(64, W - 40, 64):
            d.ellipse((gx - 1, gy - 1, gx + 1, gy + 1), fill=(40, 56, 48))

    # Thin vertical architectural guide line
    d.line([(SX0 - 24, 210), (SX0 - 24, 1540)], fill=(38, 52, 45), width=2)
    # Subtle header brand mark
    if logo_sm is not None:
        img.paste(logo_sm, (SX0, 250), logo_sm)
    return img


def synth_audio_track(spec):
    """Generate clean procedural dark-ambient pad + crisp beat clicks + node chimes."""
    dur = spec["duracion_seg"]
    n_samples = int(dur * SR)
    buf = array.array("h", [0] * n_samples)

    # Precompute beat trigger times (beat starts + staggered sub-events)
    clicks = []
    chimes = []
    for b in spec["beats"]:
        clicks.append(b["t0"])
        if b["type"] == "nodes":
            nn = len(b["nodes"])
            span = (b["t1"] - b["t0"]) * 0.65
            for i in range(nn):
                chimes.append((b["t0"] + 0.4 + (span / max(1, nn)) * i, 440.0 * (1.122 ** i)))
        elif b["type"] in ("counter", "bars"):
            chimes.append((b["t0"] + 0.35, 523.25))
            chimes.append((b["t0"] + 2.2, 659.25))
        elif b["type"] == "cta":
            chimes.append((b["t0"] + 0.25, 587.33))

    two_pi = 2.0 * math.pi
    # Base chord (D2, A2, F3, A3 — warm dark institutional luxury pad)
    f1, f2, f3 = 73.42, 110.0, 174.61

    for i in range(n_samples):
        t = i / SR
        # Smooth fade in/out envelope
        env = min(1.0, t / 0.6) * min(1.0, (dur - t) / 0.9)
        lfo = 0.85 + 0.15 * math.sin(two_pi * 0.22 * t)
        pad = (
            0.48 * math.sin(two_pi * f1 * t)
            + 0.32 * math.sin(two_pi * f2 * t)
            + 0.20 * math.sin(two_pi * f3 * t)
        ) * 0.095 * lfo * env
        buf[i] = int(clamp(pad, -0.95, 0.95) * 32767)

    # Overlay crisp subtle click on beat transitions
    for ct in clicks:
        start = int(ct * SR)
        length = int(0.055 * SR)
        for k in range(length):
            idx = start + k
            if idx >= n_samples:
                break
            kt = k / SR
            s = math.sin(two_pi * (920.0 - 520.0 * kt / 0.055) * kt) * math.exp(-kt * 68.0) * 0.22
            val = buf[idx] + int(s * 32767)
            buf[idx] = max(-32767, min(32767, val))

    # Overlay soft gold harmonic chime on key reveals
    for cht, freq in chimes:
        start = int(cht * SR)
        length = int(0.32 * SR)
        for k in range(length):
            idx = start + k
            if idx >= n_samples:
                break
            kt = k / SR
            s = (
                0.7 * math.sin(two_pi * freq * kt)
                + 0.3 * math.sin(two_pi * freq * 1.5 * kt)
            ) * math.exp(-kt * 11.5) * 0.14
            val = buf[idx] + int(s * 32767)
            buf[idx] = max(-32767, min(32767, val))

    return buf


def draw_rounded_card(d, box, fill, outline, width=2, radius=24):
    d.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def draw_eyebrow(d, fonts, x, y, text, p=1.0):
    lw = int(42 * ease_out(p))
    if lw > 2:
        d.line([(x, y + 14), (x + lw, y + 14)], fill=C_GOLD_HI, width=3)
    d.text((x + 56, y), text.upper(), font=fonts["mono_xs"], fill=C_GOLD_HI)


def render_beat(img, d, fonts, logo_big, beat, lt, bdur, gt):
    btype = beat["type"]
    p_in = ease_out(lt / 0.55)
    y_off = int((1.0 - p_in) * 28)

    if btype == "hook":
        # Frame 0 ALREADY strong & legible (no blank start!)
        p_stat = ease_out((lt + 0.25) / 0.65)
        draw_eyebrow(d, fonts, SX0, 345, beat["eyebrow"], p_stat)

        # Oversized subtle watermark metric card behind/above
        stat_box = (SX0, 415, SX1, 645)
        draw_rounded_card(d, stat_box, fill=(24, 44, 35), outline=C_GOLD, width=3, radius=28)
        # Animated gold accent bar on left of stat card
        bar_h = int(170 * p_stat)
        d.rounded_rectangle((SX0 + 24, 445, SX0 + 34, 445 + bar_h), radius=5, fill=C_GOLD_HI)
        d.text((SX0 + 62, 448), beat["big_stat"], font=fonts["stat_xl"], fill=C_GOLD_HI)

        # Main bold headline + serif italic accent
        hy = 695 + int((1.0 - p_stat) * 18)
        for line in wrap_text(d, beat["headline"], fonts["h1"], SW):
            d.text((SX0, hy), line, font=fonts["h1"], fill=C_BONE)
            hy += 88
        for line in wrap_text(d, beat["accent"], fonts["h1_it"], SW):
            d.text((SX0, hy), line, font=fonts["h1_it"], fill=C_GOLD_HI)
            hy += 94

        hy += 18
        for line in wrap_text(d, beat["sub"], fonts["body"], SW):
            d.text((SX0, hy), line, font=fonts["body"], fill=C_STONE)
            hy += 44

    elif btype == "compare":
        draw_eyebrow(d, fonts, SX0, 338, beat["eyebrow"], p_in)
        d.text((SX0, 384 + y_off // 2), beat["title"], font=fonts["h2"], fill=C_BONE)

        # Card 1: ANTES (muted dark onyx)
        p1 = ease_out((lt - 0.1) / 0.55)
        y1 = 482 + int((1 - p1) * 24)
        draw_rounded_card(d, (SX0, y1, SX1, y1 + 330), fill=(26, 26, 25), outline=(92, 68, 64), width=2, radius=26)
        d.text((SX0 + 32, y1 + 26), beat["before_label"], font=fonts["mono_sm"], fill=C_RED_MUTED)
        d.line([(SX0 + 32, y1 + 68), (SX1 - 32, y1 + 68)], fill=(65, 55, 52), width=2)
        iy = y1 + 92
        for idx, item in enumerate(beat["before_items"]):
            pi = ease_out((lt - 0.35 - idx * 0.25) / 0.4)
            if pi > 0.02:
                d.text((SX0 + 36, iy), "×", font=fonts["h3"], fill=C_RED_MUTED)
                d.text((SX0 + 80, iy + 2), item, font=fonts["body"], fill=C_STONE)
            iy += 72

        # Animated connecting arrow between BEFORE -> AFTER
        p_arr = ease_out((lt - 1.1) / 0.45)
        cx = (SX0 + SX1) // 2
        if p_arr > 0.05:
            ay0, ay1 = y1 + 332, y1 + 332 + int(62 * p_arr)
            d.line([(cx, ay0), (cx, ay1)], fill=C_GOLD_HI, width=4)
            if p_arr > 0.7:
                d.polygon([(cx - 12, ay1 - 10), (cx + 12, ay1 - 10), (cx, ay1 + 8)], fill=C_GOLD_HI)

        # Card 2: DESPUÉS (Emerald Noir + Antique Gold rim)
        p2 = ease_out((lt - 1.35) / 0.6)
        if p2 > 0.02:
            y2 = 886 + int((1 - p2) * 28)
            draw_rounded_card(d, (SX0, y2, SX1, y2 + 345), fill=(22, 46, 36), outline=C_GOLD_HI, width=3, radius=26)
            d.text((SX0 + 32, y2 + 26), beat["after_label"], font=fonts["mono_sm"], fill=C_GOLD_HI)
            d.line([(SX0 + 32, y2 + 68), (SX1 - 32, y2 + 68)], fill=C_GOLD_LO, width=2)
            iy = y2 + 94
            for idx, item in enumerate(beat["after_items"]):
                pi = ease_out((lt - 1.65 - idx * 0.28) / 0.4)
                if pi > 0.02:
                    d.text((SX0 + 36, iy), "✓", font=fonts["h3"], fill=C_EMERALD_LIT)
                    d.text((SX0 + 82, iy + 2), item, font=fonts["body"], fill=C_BONE)
                iy += 74

    elif btype == "nodes":
        draw_eyebrow(d, fonts, SX0, 332, beat["eyebrow"], p_in)
        d.text((SX0, 376 + y_off // 2), beat["title"], font=fonts["h2"], fill=C_BONE)

        nodes = beat["nodes"]
        n = len(nodes)
        top_y = 472
        card_h = 152 if n == 4 else 188
        gap = 52 if n == 4 else 68
        step_dur = (bdur * 0.64) / max(1, n)
        cx = SX0 + 68

        # Draw connecting vertical wires + traveling gold data pulses
        for i in range(n - 1):
            pw = ease_out((lt - (i + 0.55) * step_dur) / 0.45)
            if pw <= 0.02:
                continue
            wy0 = top_y + i * (card_h + gap) + card_h
            wy1 = wy0 + gap
            cur_y = int(wy0 + (wy1 - wy0) * pw)
            d.line([(cx, wy0), (cx, cur_y)], fill=C_GOLD, width=4)
            if pw > 0.85:
                d.polygon([(cx - 9, wy1 - 12), (cx + 9, wy1 - 12), (cx, wy1)], fill=C_GOLD_HI)
                # Live traveling data pulse along the connector
                pulse_f = (gt * 1.15 - i * 0.35) % 1.0
                py = int(wy0 + (wy1 - wy0) * pulse_f)
                d.ellipse((cx - 10, py - 10, cx + 10, py + 10), fill=C_GOLD_HI)
                d.ellipse((cx - 5, py - 5, cx + 5, py + 5), fill=C_BONE)

        # Draw each node card sequentially
        for i, node in enumerate(nodes):
            pn = ease_out((lt - i * step_dur) / 0.5)
            if pn <= 0.02:
                continue
            ny = top_y + i * (card_h + gap) + int((1 - pn) * 26)
            active = (lt >= i * step_dur) and (lt < (i + 1) * step_dur + 0.8)
            is_ai = "IA" in node["tag"] or "IA" in node["name"] or "CEREBRO" in node["tag"]
            fill = (26, 54, 42) if (active or is_ai) else (22, 34, 28)
            outline = C_GOLD_HI if active else (C_EMERALD_LIT if is_ai else C_GOLD_LO)
            bw = 3 if active else 2
            draw_rounded_card(d, (SX0, ny, SX1, ny + card_h), fill=fill, outline=outline, width=bw, radius=24)

            # Node index dot on left wire axis
            dot_c = C_GOLD_HI if (active or is_ai) else C_EMERALD_LIT
            d.ellipse((cx - 14, ny + card_h // 2 - 14, cx + 14, ny + card_h // 2 + 14), fill=dot_c, outline=C_ONYX, width=3)

            tx = SX0 + 114
            d.text((tx, ny + 22), node["tag"], font=fonts["mono_xs"], fill=C_GOLD_HI if active else C_EMERALD_LIT)
            d.text((tx, ny + 54), node["name"], font=fonts["h3"], fill=C_BONE)
            d.text((tx, ny + 102), node["detail"], font=fonts["body_sm"], fill=C_STONE)

    elif btype == "bars":
        draw_eyebrow(d, fonts, SX0, 338, beat["eyebrow"], p_in)
        d.text((SX0, 386 + y_off // 2), beat["title"], font=fonts["h2"], fill=C_BONE)

        bars = beat["bars"]
        max_v = max(b["value"] for b in bars)
        by = 505
        row_h = 182 if len(bars) == 4 else 220

        for i, bar in enumerate(bars):
            pb = ease_out((lt - 0.35 - i * 0.45) / 0.85)
            y0 = by + i * row_h
            # Label & animated numeric readout
            d.text((SX0, y0), bar["label"], font=fonts["h3"], fill=C_BONE if bar["tone"] == "gold" else C_STONE)
            val_c = C_GOLD_HI if bar["tone"] == "gold" else (C_EMERALD_LIT if bar["tone"] == "emerald" else C_BONE)
            tw = d.textlength(bar["display"], font=fonts["mono_md"])
            d.text((SX1 - tw, y0 + 2), bar["display"], font=fonts["mono_md"], fill=val_c)

            # Track background
            track_y0, track_y1 = y0 + 54, y0 + 112
            draw_rounded_card(d, (SX0, track_y0, SX1, track_y1), fill=(26, 32, 29), outline=(55, 68, 60), width=2, radius=16)

            # Growing bar
            ratio = max(0.08, bar["value"] / max_v)
            fill_w = max(28, int(SW * ratio * pb))
            tone_map = {
                "muted": (118, 86, 78),
                "stone": (146, 138, 126),
                "emerald": C_EMERALD_LIT,
                "gold": C_GOLD_HI,
            }
            bfill = tone_map.get(bar["tone"], C_GOLD)
            d.rounded_rectangle((SX0, track_y0, SX0 + fill_w, track_y1), radius=16, fill=bfill)
            if bar["tone"] == "gold" and pb > 0.7:
                d.rounded_rectangle((SX0, track_y0, SX1, track_y1), radius=16, outline=C_GOLD_HI, width=2)

    elif btype == "counter":
        draw_eyebrow(d, fonts, SX0, 355, beat["eyebrow"], p_in)
        d.text((SX0, 405 + y_off // 2), beat["title"], font=fonts["h2"], fill=C_BONE)

        # Big animated counter card
        pc = ease_out((lt - 0.15) / 1.8)
        cur_val = beat["start"] + (beat["end"] - beat["start"]) * pc
        num_str = f"{int(round(cur_val))}"
        if beat["end"] > beat["start"] and beat.get("unit", "").startswith("%"):
            num_str = f"+{num_str}"

        card = (SX0, 520, SX1, 880)
        draw_rounded_card(d, card, fill=(22, 46, 36), outline=C_GOLD_HI, width=3, radius=30)
        d.text((SX0 + 44, 565), num_str, font=fonts["stat_xl"], fill=C_GOLD_HI)
        d.text((SX0 + 48, 735), beat["unit"].upper(), font=fonts["mono_lg"], fill=C_BONE)

        # Animated progress underline inside card
        uw = int((SW - 88) * pc)
        d.rounded_rectangle((SX0 + 44, 825, SX1 - 44, 839), radius=7, fill=(38, 56, 47))
        if uw > 8:
            d.rounded_rectangle((SX0 + 44, 825, SX0 + 44 + uw, 839), radius=7, fill=C_GOLD_HI)

        # Subtitle
        sy = 925
        for line in wrap_text(d, beat["sub"], fonts["body"], SW):
            d.text((SX0, sy), line, font=fonts["body"], fill=C_STONE)
            sy += 44

        # 3 staggered benefit pills
        px, py = SX0, sy + 28
        for idx, pill in enumerate(beat.get("pills", [])):
            pp = ease_out((lt - 0.9 - idx * 0.3) / 0.45)
            if pp <= 0.05:
                continue
            pw = int(d.textlength(pill, font=fonts["pill"]) + 42)
            if px + pw > SX1:
                px = SX0
                py += 68
            draw_rounded_card(d, (px, py, px + pw, py + 54), fill=(26, 44, 36), outline=C_GOLD, width=2, radius=27)
            d.text((px + 21, py + 14), pill, font=fonts["pill"], fill=C_BONE)
            px += pw + 16

    elif btype == "cta":
        draw_eyebrow(d, fonts, SX0, 350, beat["eyebrow"], p_in)

        # Official 3D brand isotype centered in safe zone
        if logo_big is not None:
            lw, lh = logo_big.size
            lx = SX0 + (SW - lw) // 2
            ly = 430 + y_off
            img.paste(logo_big, (lx, ly), logo_big)

        # Headline + accented keyword
        hy = 720 + y_off // 2
        d.text((SX0, hy), beat["headline"], font=fonts["h1"], fill=C_BONE)
        d.text((SX0, hy + 86), beat["accent"], font=fonts["h1_it"], fill=C_GOLD_HI)

        sy = hy + 204
        for line in wrap_text(d, beat["sub"], fonts["body"], SW):
            d.text((SX0, sy), line, font=fonts["body"], fill=C_STONE)
            sy += 44

        # Gold CTA pill button
        p_btn = ease_out((lt - 0.45) / 0.55)
        if p_btn > 0.05:
            by = sy + 36
            draw_rounded_card(d, (SX0, by, SX1, by + 84), fill=C_GOLD_HI, outline=C_BONE, width=2, radius=42)
            txt = beat["footer_cta"]
            tw = d.textlength(txt, font=fonts["mono_sm"])
            d.text((SX0 + (SW - tw) // 2, by + 26), txt, font=fonts["mono_sm"], fill=C_ONYX)


def render_single_video(spec):
    t_start = time.time()
    vid_id = spec["id"]
    out_mp4 = os.path.join(BASE_DIR, f"{vid_id}.mp4")
    fonts = load_fonts()

    # Load official R∞ 3D isotype
    logo_raw = Image.open(LOGO_PATH).convert("RGBA")
    logo_sm = logo_raw.resize((68, int(68 * logo_raw.height / logo_raw.width)), Image.LANCZOS)
    logo_big = logo_raw.resize((360, int(360 * logo_raw.height / logo_raw.width)), Image.LANCZOS)
    backdrop = make_backdrop(logo_sm)

    dur = spec["duracion_seg"]
    total_frames = int(dur * FPS)
    beats = spec["beats"]

    # Keyframes to export for quick visual QC & mobile review dashboard
    kf_times = [1.2, 16.0, dur - 2.0]
    kf_frames = {int(kt * FPS): idx for idx, kt in enumerate(kf_times)}
    kf_dir = os.path.join(BASE_DIR, "keyframes")
    os.makedirs(kf_dir, exist_ok=True)

    # Synthesize procedural audio
    pcm = synth_audio_track(spec)

    container = av.open(out_mp4, mode="w")
    vstream = container.add_stream("libx264", rate=FPS)
    vstream.width = W
    vstream.height = H
    vstream.pix_fmt = "yuv420p"
    vstream.options = {"crf": "20", "preset": "veryfast", "movflags": "+faststart"}

    astream = container.add_stream("aac", rate=SR)
    astream.layout = "mono"
    astream.bit_rate = 96000

    for f_idx in range(total_frames):
        t = f_idx / FPS
        frame_img = backdrop.copy()
        d = ImageDraw.Draw(frame_img)

        # Top hairline progress bar (safe top y=218)
        d.rounded_rectangle((SX0, 214, SX1, 222), radius=4, fill=(36, 48, 42))
        prog_w = max(8, int(SW * (t / dur)))
        d.rounded_rectangle((SX0, 214, SX0 + prog_w, 222), radius=4, fill=C_GOLD_HI)

        # Brand header text next to small R∞ mark
        d.text((SX0 + 82, 258), "ROBERT DESIGN STUDIO", font=fonts["mono_xs"], fill=C_STONE)
        ang_txt = spec["angulo"].upper()
        atw = d.textlength(ang_txt, font=fonts["mono_xs"])
        d.text((SX1 - atw, 258), ang_txt, font=fonts["mono_xs"], fill=C_GOLD)

        # Find active beat
        active_beat = beats[-1]
        for b in beats:
            if b["t0"] <= t < b["t1"]:
                active_beat = b
                break
        lt = max(0.0, t - active_beat["t0"])
        bdur = max(0.5, active_beat["t1"] - active_beat["t0"])

        render_beat(frame_img, d, fonts, logo_big, active_beat, lt, bdur, t)

        # Synced kinetic caption bar inside title-safe zone (for ~80% muted viewers)
        cap = active_beat.get("caption")
        if cap:
            cp = ease_out(lt / 0.35)
            cy = SY_CAP + int((1 - cp) * 14)
            lines = wrap_text(d, cap, fonts["cap"], SW - 58)
            box_h = 34 + len(lines) * 44
            draw_rounded_card(d, (SX0, cy, SX1, cy + box_h), fill=(16, 22, 19), outline=C_GOLD_LO, width=2, radius=18)
            d.rounded_rectangle((SX0 + 16, cy + 16, SX0 + 23, cy + box_h - 16), radius=3, fill=C_GOLD_HI)
            ty = cy + 17
            for line in lines:
                d.text((SX0 + 38, ty), line, font=fonts["cap"], fill=C_BONE)
                ty += 44

        if f_idx in kf_frames:
            frame_img.resize((360, 640), Image.LANCZOS).save(
                os.path.join(kf_dir, f"{vid_id}_kf{kf_frames[f_idx]}.jpg"), quality=86
            )

        vframe = av.VideoFrame.from_image(frame_img)
        for packet in vstream.encode(vframe):
            container.mux(packet)

    # Flush video
    for packet in vstream.encode():
        container.mux(packet)

    # Encode audio in 1024-sample chunks
    chunk = 1024
    pts = 0
    for start in range(0, len(pcm), chunk):
        seg = pcm[start : start + chunk]
        if len(seg) < chunk:
            seg = array.array("h", list(seg) + [0] * (chunk - len(seg)))
        aframe = av.AudioFrame(format="s16", layout="mono", samples=chunk)
        aframe.sample_rate = SR
        aframe.planes[0].update(seg.tobytes())
        aframe.pts = pts
        pts += chunk
        for packet in astream.encode(aframe):
            container.mux(packet)
    for packet in astream.encode():
        container.mux(packet)

    container.close()

    # Write per-video metadata_XX.json
    num = vid_id.split("_")[1]
    meta_path = os.path.join(BASE_DIR, f"metadata_{num}.json")
    meta = {
        "id": vid_id,
        "archivo_video": f"./output/semana_actual/{vid_id}.mp4",
        "formato": "1080x1920 (9:16) H.264 + AAC 24fps",
        "duracion_seg": dur,
        "estado": "pendiente_aprobacion",
        "angulo": spec["angulo"],
        "angulo_key": spec["angulo_key"],
        "hook_key": spec["hook_key"],
        "visual_key": spec["visual_key"],
        "cta_key": spec["cta_key"],
        "titulo": spec["titulo"],
        "gancho_0_3s": spec["gancho_0_3s"],
        "descripcion": spec["descripcion"],
        "hashtags": spec["hashtags"],
        "programacion_sugerida": {
            "dia": spec["dia"],
            "fecha": spec["fecha_sugerida"],
            "timezone": "America/Caracas (VET, UTC-4)",
            "horas": spec["horas_vet"],
            "destinos": ["Instagram Reels", "YouTube Shorts", "TikTok"],
        },
    }
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)

    size_mb = os.path.getsize(out_mp4) / (1024 * 1024)
    return (vid_id, round(time.time() - t_start, 1), round(size_mb, 2))


def main():
    with open(os.path.join(BASE_DIR, "guiones_semana.json"), encoding="utf-8") as f:
        plan = json.load(f)
    videos = plan["videos"]
    t0 = time.time()
    workers = min(2, multiprocessing.cpu_count())
    with multiprocessing.Pool(workers) as pool:
        results = pool.map(render_single_video, videos)
    for vid_id, secs, mb in results:
        print(f"OK {vid_id}.mp4 | {mb} MB | {secs}s")
    print(f"TOTAL: {len(results)} videos in {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
