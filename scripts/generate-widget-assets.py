"""Generate stitched-leather Android widget backgrounds and brand logo matching Pitaka's in-app theme."""
import math
import os
from PIL import Image, ImageDraw, ImageFont

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX_DIR = os.path.join(ROOT_DIR, "assets", "textures")
BRAND_DIR = os.path.join(ROOT_DIR, "assets", "brand")
CARDS_DIR = os.path.join(ROOT_DIR, "assets", "cards")
LOGOS_DIR = os.path.join(ROOT_DIR, "assets", "logos")
WORDMARKS_DIR = os.path.join(ROOT_DIR, "assets", "wordmarks")
FONT_DIR = os.path.join(ROOT_DIR, "node_modules", "@expo-google-fonts", "poppins")
OUT_DIR = os.path.join(
    ROOT_DIR, "android", "app", "src", "main", "res", "drawable-nodpi"
)

LEATHER_FINISHES = [
    ("navy", "#486077", "#243b50", "#142638", "#132536", "#a2b0bd"),
    ("brown", "#ab7c55", "#835638", "#45291b", "#45291b", "#e0c3a6"),
    ("black", "#55595c", "#292b2c", "#121414", "#121414", "#b7b9b6"),
    ("green", "#5d725c", "#354b3d", "#1d2d23", "#1d2d23", "#bdc9b6"),
    ("red", "#a64f4f", "#702729", "#3c1518", "#3c1518", "#e1babc"),
    ("tan", "#c9a273", "#a67443", "#694227", "#694227", "#f0d7b6"),
    ("slate", "#5e6d7a", "#3a4652", "#1e262e", "#1e262e", "#c0cad3"),
    ("plum", "#7e4f6e", "#4e2d44", "#2a1624", "#2a1624", "#d9bdd0"),
    ("olive", "#7d7b50", "#515032", "#2b2b1a", "#2b2b1a", "#d7d5b5"),
]


def hex_to_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def lerp_rgb(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def rounded_rect_points(x0, y0, x1, y1, r, steps_per_corner=24):
    """Return dense evenly-spaced polyline points around a rounded rectangle."""
    r = max(0, min(r, (x1 - x0) / 2, (y1 - y0) / 2))
    pts = []

    def add_line(p0, p1, n=40):
        for i in range(n):
            t = i / n
            pts.append((p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t))

    def add_arc(cx, cy, start_deg, end_deg):
        for i in range(steps_per_corner):
            ang = math.radians(
                start_deg + (end_deg - start_deg) * (i / steps_per_corner)
            )
            pts.append((cx + r * math.cos(ang), cy + r * math.sin(ang)))

    add_line((x0 + r, y0), (x1 - r, y0), 80)
    add_arc(x1 - r, y0 + r, -90, 0)
    add_line((x1, y0 + r), (x1, y1 - r), 60)
    add_arc(x1 - r, y1 - r, 0, 90)
    add_line((x1 - r, y1), (x0 + r, y1), 80)
    add_arc(x0 + r, y1 - r, 90, 180)
    add_line((x0, y1 - r), (x0, y0 + r), 60)
    add_arc(x0 + r, y0 + r, 180, 270)
    return pts


def draw_dashed_rounded_rect(draw, box, r, color_rgba, width, dash_len, gap_len):
    x0, y0, x1, y1 = box
    pts = rounded_rect_points(x0, y0, x1, y1, r)
    n = len(pts)
    cum = [0.0]
    for i in range(1, n + 1):
        p0 = pts[i - 1]
        p1 = pts[i % n]
        cum.append(cum[-1] + math.hypot(p1[0] - p0[0], p1[1] - p0[1]))
    total = cum[-1]
    period = dash_len + gap_len
    count = max(1, round(total / period))
    exact_period = total / count
    exact_dash = exact_period * (dash_len / period)

    def sample(s):
        s = s % total
        lo, hi = 0, n
        while lo < hi - 1:
            mid = (lo + hi) // 2
            if cum[mid] <= s:
                lo = mid
            else:
                hi = mid
        seg = cum[lo + 1] - cum[lo]
        t = 0.0 if seg == 0 else (s - cum[lo]) / seg
        p0 = pts[lo]
        p1 = pts[(lo + 1) % n]
        return (p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t)

    for k in range(count):
        s_start = k * exact_period
        s_end = s_start + exact_dash
        steps = max(2, int(math.ceil(exact_dash / 3)))
        seg_pts = [
            sample(s_start + (s_end - s_start) * (i / steps)) for i in range(steps + 1)
        ]
        draw.line(seg_pts, fill=color_rgba, width=width, joint="curve")


def tile_tinted_texture(tex_path, target_w, target_h, tint_rgb, opacity, scale=2):
    """Tile one of the app's exact PNG grain textures tinted to tint_rgb."""
    tile = Image.open(tex_path).convert("RGBA")
    tw, th = tile.size
    if scale != 1:
        tile = tile.resize((tw * scale, th * scale), Image.Resampling.NEAREST)
        tw, th = tile.size

    # Recolor RGB to tint_rgb and scale alpha by opacity
    r, g, b = tint_rgb
    _, _, _, a = tile.split()
    a_scaled = a.point(lambda px: int(round(px * opacity)))
    tinted = Image.merge(
        "RGBA",
        (
            Image.new("L", (tw, th), r),
            Image.new("L", (tw, th), g),
            Image.new("L", (tw, th), b),
            a_scaled,
        ),
    )

    layer = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    for y in range(0, target_h, th):
        for x in range(0, target_w, tw):
            layer.paste(tinted, (x, y))
    return layer


def apply_app_dark_textures(base, rgb_thread, scale=2):
    """Mirror SharedUI.tsx DarkLeatherSurface texture layers + subtle Saffiano weave."""
    W, H = base.size
    dark_tex = os.path.join(TEX_DIR, "leather-grain-dark.png")
    light_tex = os.path.join(TEX_DIR, "leather-grain-light.png")
    saffiano_tex = os.path.join(TEX_DIR, "saffiano-grain.png")

    # Subtle diagonal Saffiano weave matching the app's background character
    base = Image.alpha_composite(
        base, tile_tinted_texture(saffiano_tex, W, H, hex_to_rgb("#071522"), 0.24, scale=scale)
    )
    base = Image.alpha_composite(
        base, tile_tinted_texture(saffiano_tex, W, H, rgb_thread, 0.08, scale=scale)
    )
    # Exact DarkLeatherSurface grain stack (dark #071522 @ 0.42 + thread @ 0.24)
    base = Image.alpha_composite(
        base, tile_tinted_texture(dark_tex, W, H, hex_to_rgb("#071522"), 0.42, scale=scale)
    )
    base = Image.alpha_composite(
        base, tile_tinted_texture(light_tex, W, H, rgb_thread, 0.24, scale=scale)
    )
    return base


def build_card(w, h, radius, c_top, c_mid, c_bot, c_edge, c_thread):
    ss = 2
    W, H, R = w * ss, h * ss, radius * ss

    base = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bpx = base.load()
    rgb_top = hex_to_rgb(c_top)
    rgb_mid = hex_to_rgb(c_mid)
    rgb_bot = hex_to_rgb(c_bot)
    rgb_edge = hex_to_rgb(c_edge)
    rgb_thread = hex_to_rgb(c_thread)

    # Diagonal gradient matching DarkLeatherSurface (0..0.55 mid, 0.55..1 bot) + top sheen
    for y in range(H):
        ny = y / (H - 1)
        sheen = max(0.0, (0.28 - ny) / 0.28) * 0.14
        for x in range(W):
            nx = x / (W - 1)
            t = max(0.0, min(1.0, 0.15 * nx + 0.85 * ny))
            if t < 0.55:
                col = rgb_mid
            else:
                col = lerp_rgb(rgb_mid, rgb_bot, (t - 0.55) / 0.45)
            if sheen > 0:
                col = lerp_rgb(col, rgb_top, sheen * (1.0 - 0.3 * nx))
            bpx[x, y] = (*col, 255)

    # Apply the exact app textures (scale=4 at 2x supersample => exact 2x final texture scale)
    base = apply_app_dark_textures(base, rgb_thread, scale=4)

    draw = ImageDraw.Draw(base, "RGBA")
    draw.rounded_rectangle(
        [1, 1, W - 2, H - 2],
        radius=R,
        outline=(*rgb_edge, 235),
        width=3 * ss,
    )
    draw.rounded_rectangle(
        [3 * ss, 3 * ss, W - 1 - 3 * ss, H - 1 - 3 * ss],
        radius=max(8, R - 3 * ss),
        outline=(255, 255, 255, 28),
        width=ss,
    )

    # Double dashed stitching matching DarkLeatherSurface
    o_in = 6 * ss
    draw_dashed_rounded_rect(
        draw,
        (o_in, o_in, W - 1 - o_in, H - 1 - o_in),
        r=max(8, R - o_in),
        color_rgba=(*rgb_thread, 190),
        width=max(2, round(1.35 * ss)),
        dash_len=5.5 * ss,
        gap_len=4.2 * ss,
    )
    i_in = 10.5 * ss
    draw_dashed_rounded_rect(
        draw,
        (i_in, i_in, W - 1 - i_in, H - 1 - i_in),
        r=max(6, R - i_in),
        color_rgba=(*rgb_thread, 88),
        width=max(1, round(0.95 * ss)),
        dash_len=5.0 * ss,
        gap_len=4.5 * ss,
    )

    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, W - 1, H - 1], radius=R, fill=255)
    base.putalpha(mask)

    return base.resize((w, h), Image.Resampling.LANCZOS)


def build_pill_light(w=426, h=126, radius=39):
    """Unified stitched ivory pill matching QuickAiOverlayActivity makeStitchedPill (3x dp scale)."""
    ss = 2
    W, H, R = w * ss, h * ss, radius * ss
    base = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bpx = base.load()
    c_top = hex_to_rgb("#faf8f2")
    c_bot = hex_to_rgb("#e8e3d8")
    for y in range(H):
        t = y / (H - 1)
        col = lerp_rgb(c_top, c_bot, t)
        for x in range(W):
            bpx[x, y] = (*col, 255)

    light_tex = os.path.join(TEX_DIR, "leather-grain-light.png")
    saffiano_tex = os.path.join(TEX_DIR, "saffiano-grain.png")
    base = Image.alpha_composite(
        base, tile_tinted_texture(saffiano_tex, W, H, hex_to_rgb("#292b2c"), 0.06, scale=4)
    )
    base = Image.alpha_composite(
        base, tile_tinted_texture(light_tex, W, H, hex_to_rgb("#292b2c"), 0.10, scale=4)
    )

    draw = ImageDraw.Draw(base, "RGBA")
    draw.rounded_rectangle([1, 1, W - 2, H - 2], radius=R, outline=(18, 20, 20, 75), width=3 * ss)
    # 3.5dp inset at 3x dp => 10.5px => 21px at 2x supersample
    inset = round(10.5 * ss)
    draw_dashed_rounded_rect(
        draw,
        (inset, inset, W - 1 - inset, H - 1 - inset),
        r=max(6, R - inset),
        color_rgba=(41, 43, 44, 120),
        width=max(2, round(3.3 * ss)),
        dash_len=12.0 * ss,
        gap_len=9.0 * ss,
    )
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, W - 1, H - 1], radius=R, fill=255)
    base.putalpha(mask)
    return base.resize((w, h), Image.Resampling.LANCZOS)


def build_pill_dark(w, h, radius, c_mid, c_bot, c_edge, c_thread):
    """Unified stitched dark leather pill matching QuickAiOverlayActivity makeStitchedPill (3x dp scale)."""
    ss = 2
    W, H, R = w * ss, h * ss, radius * ss
    base = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bpx = base.load()
    rgb_bot = hex_to_rgb(c_bot)
    rgb_edge = hex_to_rgb(c_edge)
    rgb_thread = hex_to_rgb(c_thread)
    for y in range(H):
        t = y / (H - 1)
        col = lerp_rgb(rgb_bot, rgb_edge, t)
        for x in range(W):
            bpx[x, y] = (*col, 255)

    base = apply_app_dark_textures(base, rgb_thread, scale=4)

    draw = ImageDraw.Draw(base, "RGBA")
    draw.rounded_rectangle([1, 1, W - 2, H - 2], radius=R, outline=(*rgb_thread, 145), width=3 * ss)
    inset = round(10.5 * ss)
    draw_dashed_rounded_rect(
        draw,
        (inset, inset, W - 1 - inset, H - 1 - inset),
        r=max(6, R - inset),
        color_rgba=(*rgb_thread, 165),
        width=max(2, round(3.3 * ss)),
        dash_len=12.0 * ss,
        gap_len=9.0 * ss,
    )
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, W - 1, H - 1], radius=R, fill=255)
    base.putalpha(mask)
    return base.resize((w, h), Image.Resampling.LANCZOS)


def build_unified_widget_icons():
    """Generate crisp 4x retina vector icons matching Pitaka's in-app stroke style."""
    s = 96
    # 1. Dark + icon (for ivory + Log and compact + buttons)
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im, "RGBA")
    ink = (18, 20, 20, 255)
    d.rounded_rectangle([18, 42, 78, 54], radius=6, fill=ink)
    d.rounded_rectangle([42, 18, 54, 78], radius=6, fill=ink)
    im.save(os.path.join(OUT_DIR, "widget_icon_plus_dark.png"), optimize=True)

    # 2. White 4-point sparkle icon (for dark AI pills)
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im, "RGBA")
    draw_sparkle(d, s / 2, s / 2, s * 0.42, (246, 247, 242, 255))
    im.save(os.path.join(OUT_DIR, "widget_icon_sparkle.png"), optimize=True)

    # 3. Soft silver chevron-right icon (for Monthly Pulse Tap to set / Set)
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im, "RGBA")
    thread = (183, 185, 182, 255)
    pts = [(36, 18), (64, 48), (36, 78)]
    d.line(pts, fill=thread, width=10, joint="curve")
    for (cx, cy) in (pts[0], pts[2]):
        d.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill=thread)
    im.save(os.path.join(OUT_DIR, "widget_icon_chevron_thread.png"), optimize=True)

    # 4. Crisp white Eye & Eye-Off icons (for per-widget independent visibility toggles)
    def make_eye(closed=False):
        ss = s * 2  # 2x supersample for ultra-clean anti-aliased strokes
        ov = Image.new("RGBA", (ss, ss), (0, 0, 0, 0))
        od = ImageDraw.Draw(ov, "RGBA")
        col = (246, 247, 242, 235)
        lw = 14
        cx, cy = ss / 2, ss / 2
        # Build smooth almond eye curve using cubic Bezier points
        def bezier(p0, p1, p2, p3, n=28):
            out_pts = []
            for i in range(n + 1):
                t = i / n
                mt = 1 - t
                x = mt**3 * p0[0] + 3 * mt**2 * t * p1[0] + 3 * mt * t**2 * p2[0] + t**3 * p3[0]
                y = mt**3 * p0[1] + 3 * mt**2 * t * p1[1] + 3 * mt * t**2 * p2[1] + t**3 * p3[1]
                out_pts.append((x, y))
            return out_pts

        left = (22, cy)
        right = (ss - 22, cy)
        top_arc = bezier(left, (56, 36), (ss - 56, 36), right)
        bot_arc = bezier(right, (ss - 56, ss - 36), (56, ss - 36), left)
        od.line(top_arc, fill=col, width=lw, joint="curve")
        od.line(bot_arc, fill=col, width=lw, joint="curve")
        for (px, py) in (left, right):
            od.ellipse([px - lw / 2, py - lw / 2, px + lw / 2, py + lw / 2], fill=col)

        # Pupil ring
        r = 22
        od.ellipse([cx - r, cy - r, cx + r, cy + r], outline=col, width=lw)

        if closed:
            # Clear a subtle dark gap along the diagonal slash for crisp legibility
            slash_a = (36, 36)
            slash_b = (ss - 36, ss - 36)
            od.line([slash_a, slash_b], fill=(0, 0, 0, 0), width=lw + 14)
            od.line([slash_a, slash_b], fill=col, width=lw)
            for (px, py) in (slash_a, slash_b):
                od.ellipse([px - lw / 2, py - lw / 2, px + lw / 2, py + lw / 2], fill=col)

        return ov.resize((s, s), Image.Resampling.LANCZOS)

    make_eye(False).save(os.path.join(OUT_DIR, "widget_icon_eye.png"), optimize=True)
    make_eye(True).save(os.path.join(OUT_DIR, "widget_icon_eye_off.png"), optimize=True)


def build_pitaka_title_drawable():
    src = os.path.join(BRAND_DIR, "pitaka-title-white.webp")
    im = Image.open(src).convert("RGBA")
    bbox = im.getbbox()
    if bbox:
        im = im.crop(bbox)
    # Tight crisp 4x retina width matching height 22dp (ratio ~3.07:1)
    target_h = 88
    target_w = round(im.width * (target_h / im.height))
    out = im.resize((target_w, target_h), Image.Resampling.LANCZOS)
    out.save(os.path.join(OUT_DIR, "widget_pitaka_title.png"), optimize=True)
    return target_w, target_h


def load_poppins(weight_dir, filename, size):
    return ImageFont.truetype(os.path.join(FONT_DIR, weight_dir, filename), size)


def draw_sparkle(draw, cx, cy, r, color):
    """Draw a crisp 4-point AI sparkle star without relying on font glyphs."""
    inner = r * 0.34
    pts = [
        (cx, cy - r),
        (cx + inner, cy - inner),
        (cx + r, cy),
        (cx + inner, cy + inner),
        (cx, cy + r),
        (cx - inner, cy + inner),
        (cx - r, cy),
        (cx - inner, cy - inner),
    ]
    draw.polygon(pts, fill=color)


def draw_mixed_text(draw, x, y, text, font, peso_font, fill, peso_y_offset=0):
    """Draw text with Poppins, falling back to Segoe UI Bold for the Philippine Peso sign."""
    cur_x = x
    for ch in text:
        if ch == "₱":
            draw.text((cur_x, y + peso_y_offset), ch, font=peso_font, fill=fill)
            cur_x += draw.textlength(ch, font=peso_font)
        else:
            draw.text((cur_x, y), ch, font=font, fill=fill)
            cur_x += draw.textlength(ch, font=font)
    return cur_x


def measure_mixed_text(draw, text, font, peso_font):
    w = 0.0
    for ch in text:
        w += draw.textlength(ch, font=peso_font if ch == "₱" else font)
    return w


def draw_centered_mixed(draw, cx, cy, text, font, peso_font, fill, peso_y_offset=0):
    tw = measure_mixed_text(draw, text, font, peso_font)
    bbox = draw.textbbox((0, 0), "8", font=font)
    th = bbox[3] - bbox[1]
    draw_mixed_text(
        draw,
        cx - tw / 2,
        cy - th / 2 - bbox[1],
        text,
        font,
        peso_font,
        fill,
        peso_y_offset=peso_y_offset,
    )


def draw_centered_text(draw, cx, cy, text, font, fill):
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    draw.text((cx - tw / 2 - bbox[0], cy - th / 2 - bbox[1]), text, font=font, fill=fill)


def build_previews(card_4x2, card_2x2, pill_light, pill_dark, pill_sq_light, pill_sq_dark, title_img):
    white = (246, 247, 242, 255)
    thread = (183, 185, 182, 255)
    ink = (18, 20, 20, 255)
    green = (110, 231, 183, 255)
    track = (85, 89, 92, 255)
    divider = (255, 255, 255, 44)
    peso_path = "C:/Windows/Fonts/segoeuib.ttf"

    f_med_20 = load_poppins("500Medium", "Poppins_500Medium.ttf", 21)
    f_med_22 = load_poppins("500Medium", "Poppins_500Medium.ttf", 23)
    f_semi_20 = load_poppins("600SemiBold", "Poppins_600SemiBold.ttf", 20)
    f_semi_22 = load_poppins("600SemiBold", "Poppins_600SemiBold.ttf", 22)
    f_bold_20 = load_poppins("700Bold", "Poppins_700Bold.ttf", 20)
    f_bold_22 = load_poppins("700Bold", "Poppins_700Bold.ttf", 22)
    f_bold_28 = load_poppins("700Bold", "Poppins_700Bold.ttf", 28)
    f_bold_38 = load_poppins("700Bold", "Poppins_700Bold.ttf", 38)
    f_xbold_30 = load_poppins("800ExtraBold", "Poppins_800ExtraBold.ttf", 28)
    f_xbold_32 = load_poppins("800ExtraBold", "Poppins_800ExtraBold.ttf", 30)
    f_xbold_42 = load_poppins("800ExtraBold", "Poppins_800ExtraBold.ttf", 40)
    f_xbold_60 = load_poppins("800ExtraBold", "Poppins_800ExtraBold.ttf", 58)

    p_semi_22 = ImageFont.truetype(peso_path, 22)
    p_xbold_30 = ImageFont.truetype(peso_path, 28)
    p_xbold_32 = ImageFont.truetype(peso_path, 30)
    p_xbold_42 = ImageFont.truetype(peso_path, 39)
    p_xbold_60 = ImageFont.truetype(peso_path, 55)

    def scaled_title(target_h):
        tw = round(title_img.width * (target_h / title_img.height))
        return title_img.resize((tw, target_h), Image.Resampling.LANCZOS)

    def draw_rounded_bar(im, box, fill_ratio, fill_col, track_col):
        x0, y0, x1, y1 = box
        h = y1 - y0
        r = h
        ov = Image.new("RGBA", ((x1 - x0) * 2, h * 2), (0, 0, 0, 0))
        od = ImageDraw.Draw(ov, "RGBA")
        od.rounded_rectangle([0, 0, ov.width - 1, ov.height - 1], radius=r, fill=track_col)
        fw = max(r * 2, round(ov.width * fill_ratio))
        od.rounded_rectangle([0, 0, fw - 1, ov.height - 1], radius=r, fill=fill_col)
        im.alpha_composite(ov.resize((x1 - x0, h), Image.Resampling.LANCZOS), (x0, y0))

    # 1. QuickLog 4x2 preview
    im = card_4x2.copy()
    t4 = scaled_title(44)
    im.alpha_composite(t4, (40, 38))
    d = ImageDraw.Draw(im, "RGBA")
    bb = d.textbbox((0, 0), "AVAILABLE FUNDS", font=f_bold_20)
    d.text((700 - (bb[2] - bb[0]), 48), "AVAILABLE FUNDS", font=f_bold_20, fill=thread)
    draw_centered_mixed(d, 370, 146, "₱88,021.50", f_xbold_60, p_xbold_60, white, peso_y_offset=4)
    draw_centered_text(d, 370, 196, "5 cards in your wallet", f_med_22, thread)
    pl = pill_light.resize((284, 88), Image.Resampling.LANCZOS)
    pd = pill_dark.resize((284, 88), Image.Resampling.LANCZOS)
    im.alpha_composite(pl, (40, 224))
    im.alpha_composite(pd, (416, 224))
    d = ImageDraw.Draw(im, "RGBA")
    draw_centered_text(d, 182, 268, "+  Log", f_bold_28, ink)
    draw_sparkle(d, 534, 268, 12, white)
    d.text((554, 249), "AI", font=f_bold_28, fill=white)
    im.save(os.path.join(OUT_DIR, "widget_preview_quick_log.png"), optimize=True)

    # 2. MonthlyPulse 4x2 preview
    im = card_4x2.copy()
    im.alpha_composite(t4, (40, 38))
    d = ImageDraw.Draw(im, "RGBA")
    bb = d.textbbox((0, 0), "December", font=f_semi_22)
    d.text((700 - (bb[2] - bb[0]), 48), "December", font=f_semi_22, fill=thread)

    cols = [
        (160, "Spent today", "-₱1,856.35", white),
        (395, "December net", "+₱12,450.00", green),
        (615, "Saved", "38%", white),
    ]
    for cx, lbl, val, vcol in cols:
        draw_centered_text(d, cx, 134, lbl, f_semi_20, thread)
        draw_centered_mixed(d, cx, 174, val, f_xbold_30, p_xbold_30, vcol, peso_y_offset=2)
    d.rectangle([278, 124, 279, 188], fill=divider)
    d.rectangle([518, 124, 519, 188], fill=divider)

    d.rectangle([40, 226, 700, 227], fill=divider)
    d.text((40, 246), "62% used", font=f_bold_22, fill=white)
    tw_left = measure_mixed_text(d, "₱7,600.00 left", f_semi_22, p_semi_22)
    draw_mixed_text(d, 700 - tw_left, 246, "₱7,600.00 left", f_semi_22, p_semi_22, thread, peso_y_offset=1)
    draw_rounded_bar(im, (40, 290, 700, 304), 0.62, green, track)
    im.save(os.path.join(OUT_DIR, "widget_preview_monthly_pulse.png"), optimize=True)

    # 3. QuickLog Compact 2x2 preview
    im = card_2x2.copy()
    tc = scaled_title(54)
    im.alpha_composite(tc, ((370 - tc.width) // 2, 30))
    d = ImageDraw.Draw(im, "RGBA")
    draw_centered_text(d, 185, 136, "AVAILABLE FUNDS", f_bold_20, thread)
    draw_centered_mixed(d, 185, 176, "₱88,021.50", f_xbold_42, p_xbold_42, white, peso_y_offset=3)
    draw_centered_text(d, 185, 218, "5 cards", f_med_20, thread)
    pql = pill_sq_light.resize((134, 78), Image.Resampling.LANCZOS)
    pqd = pill_sq_dark.resize((134, 78), Image.Resampling.LANCZOS)
    im.alpha_composite(pql, (36, 256))
    im.alpha_composite(pqd, (200, 256))
    d = ImageDraw.Draw(im, "RGBA")
    draw_centered_text(d, 103, 294, "+", f_bold_38, ink)
    draw_sparkle(d, 267, 295, 13, white)
    im.save(os.path.join(OUT_DIR, "widget_preview_quick_log_compact.png"), optimize=True)

    # 4. MonthlyPulse Compact 2x2 preview
    im = card_2x2.copy()
    ts = scaled_title(34)
    im.alpha_composite(ts, (36, 36))
    d = ImageDraw.Draw(im, "RGBA")
    bb = d.textbbox((0, 0), "Dec", font=f_semi_22)
    d.text((334 - (bb[2] - bb[0]), 40), "Dec", font=f_semi_22, fill=thread)
    draw_centered_text(d, 185, 118, "Spent today", f_semi_20, thread)
    draw_centered_mixed(d, 185, 150, "-₱1,856.35", f_xbold_32, p_xbold_32, white, peso_y_offset=2)
    d.rectangle([42, 178, 328, 179], fill=divider)
    draw_centered_text(d, 185, 206, "Dec net", f_semi_20, thread)
    draw_centered_mixed(d, 185, 238, "+₱12,450.00", f_xbold_32, p_xbold_32, green, peso_y_offset=2)
    d.text((36, 280), "Budget", font=f_bold_20, fill=white)
    bb = d.textbbox((0, 0), "62%", font=f_semi_20)
    d.text((334 - (bb[2] - bb[0]), 280), "62%", font=f_semi_20, fill=thread)
    draw_rounded_bar(im, (36, 314, 334, 326), 0.62, green, track)
    im.save(os.path.join(OUT_DIR, "widget_preview_monthly_pulse_compact.png"), optimize=True)


def _sample_quad_bezier(p0, p1, p2, steps=28):
    return [
        (
            (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t ** 2 * p2[0],
            (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t ** 2 * p2[1],
        )
        for t in (i / steps for i in range(1, steps + 1))
    ]


def _sample_cubic_bezier(p0, p1, p2, p3, steps=32):
    return [
        (
            (1 - t) ** 3 * p0[0]
            + 3 * (1 - t) ** 2 * t * p1[0]
            + 3 * (1 - t) * t ** 2 * p2[0]
            + t ** 3 * p3[0],
            (1 - t) ** 3 * p0[1]
            + 3 * (1 - t) ** 2 * t * p1[1]
            + 3 * (1 - t) * t ** 2 * p2[1]
            + t ** 3 * p3[1],
        )
        for t in (i / steps for i in range(1, steps + 1))
    ]


def _wallet_pocket_polygon(sx, sy, inset_mode="outline", pad_y=0.0):
    """Exact bezier paths from src/components/PhysicalWallet.tsx (350x158 viewBox)."""
    if inset_mode == "outline":
        pts = [(1, 26)]
        pts += _sample_quad_bezier((1, 26), (1, 2), (25, 2))
        pts += _sample_cubic_bezier((25, 2), (48, 2), (54, 15), (78, 15))
        pts.append((272, 15))
        pts += _sample_cubic_bezier((272, 15), (296, 15), (302, 2), (325, 2))
        pts += _sample_quad_bezier((325, 2), (349, 2), (349, 26))
        pts.append((349, 131))
        pts += _sample_quad_bezier((349, 131), (349, 157), (323, 157))
        pts.append((27, 157))
        pts += _sample_quad_bezier((27, 157), (1, 157), (1, 131))
    elif inset_mode == "seam":
        pts = [(8, 26)]
        pts += _sample_quad_bezier((8, 26), (8, 9), (26, 9))
        pts += _sample_cubic_bezier((26, 9), (48, 9), (55, 22), (78, 22))
        pts.append((272, 22))
        pts += _sample_cubic_bezier((272, 22), (295, 22), (302, 9), (324, 9))
        pts += _sample_quad_bezier((324, 9), (342, 9), (342, 26))
        pts.append((342, 130))
        pts += _sample_quad_bezier((342, 130), (342, 150), (322, 150))
        pts.append((28, 150))
        pts += _sample_quad_bezier((28, 150), (8, 150), (8, 130))
    else:
        pts = [(13, 27)]
        pts += _sample_quad_bezier((13, 27), (13, 14), (27, 14))
        pts += _sample_cubic_bezier((27, 14), (48, 14), (55, 27), (78, 27))
        pts.append((272, 27))
        pts += _sample_cubic_bezier((272, 27), (295, 27), (302, 14), (323, 14))
        pts += _sample_quad_bezier((323, 14), (337, 14), (337, 27))
        pts.append((337, 129))
        pts += _sample_quad_bezier((337, 129), (337, 145), (321, 145))
        pts.append((29, 145))
        pts += _sample_quad_bezier((29, 145), (13, 145), (13, 129))
    return [(x * sx, y * sy + pad_y) for (x, y) in pts]


def _draw_dashed_polygon(draw, pts, color_rgba, width, dash_len, gap_len):
    n = len(pts)
    cum = [0.0]
    for i in range(1, n + 1):
        p0, p1 = pts[i - 1], pts[i % n]
        cum.append(cum[-1] + math.hypot(p1[0] - p0[0], p1[1] - p0[1]))
    total = cum[-1]
    period = dash_len + gap_len
    count = max(1, round(total / period))
    exact_period = total / count
    exact_dash = exact_period * (dash_len / period)

    def sample(s):
        s = s % total
        lo, hi = 0, n
        while lo < hi - 1:
            mid = (lo + hi) // 2
            if cum[mid] <= s:
                lo = mid
            else:
                hi = mid
        seg = cum[lo + 1] - cum[lo]
        t = 0.0 if seg == 0 else (s - cum[lo]) / seg
        p0, p1 = pts[lo], pts[(lo + 1) % n]
        return (p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t)

    for k in range(count):
        s0 = k * exact_period
        s1 = s0 + exact_dash
        steps = max(2, int(math.ceil(exact_dash / 3)))
        seg_pts = [sample(s0 + (s1 - s0) * (i / steps)) for i in range(steps + 1)]
        draw.line(seg_pts, fill=color_rgba, width=width, joint="curve")


def build_wallet_back(w, h, radius, c_top, c_mid, c_bot, c_edge, c_thread):
    """Build stitched leather backplate matching PhysicalWallet rear wall."""
    ss = 2
    W, H, R = w * ss, h * ss, radius * ss
    base = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bpx = base.load()
    rgb_mid = hex_to_rgb(c_mid)
    rgb_bot = hex_to_rgb(c_bot)
    rgb_edge = hex_to_rgb(c_edge)
    rgb_thread = hex_to_rgb(c_thread)
    for y in range(H):
        t = y / (H - 1)
        col = lerp_rgb(lerp_rgb(rgb_mid, rgb_bot, 0.35), rgb_edge, t * 0.85)
        for x in range(W):
            bpx[x, y] = (*col, 255)
    base = apply_app_dark_textures(base, rgb_thread, scale=4)

    draw = ImageDraw.Draw(base, "RGBA")
    draw.rounded_rectangle([1, 1, W - 2, H - 2], radius=R, outline=(*rgb_edge, 235), width=3 * ss)
    # Subtle inner vertical stitching visible behind the cards on left & right sides
    for x_off, alpha in ((6 * ss, 165), (10.5 * ss, 78)):
        draw_dashed_rounded_rect(
            draw,
            (x_off, x_off, W - 1 - x_off, H - 1 - x_off),
            r=max(8, R - x_off),
            color_rgba=(*rgb_thread, alpha),
            width=max(1, round(1.15 * ss)),
            dash_len=5.2 * ss,
            gap_len=4.2 * ss,
        )

    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, W - 1, H - 1], radius=R, fill=255)
    base.putalpha(mask)
    return base.resize((w, h), Image.Resampling.LANCZOS)


def build_wallet_pocket(w, h, c_top, c_mid, c_bot, c_edge, c_thread):
    """Build exact curved PhysicalWallet front pocket overlay with double stitching & button wells."""
    ss = 2
    pad_top = 10  # room for soft drop shadow cast onto tucked cards
    W = w * ss
    H = (h + pad_top) * ss
    sx = W / 350.0
    sy = (h * ss) / 158.0
    py = pad_top * ss

    rgb_top = hex_to_rgb(c_top)
    rgb_mid = hex_to_rgb(c_mid)
    rgb_bot = hex_to_rgb(c_bot)
    rgb_edge = hex_to_rgb(c_edge)
    rgb_thread = hex_to_rgb(c_thread)

    base = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bpx = base.load()
    for y in range(H):
        ny = max(0.0, min(1.0, (y - py) / (h * ss)))
        sheen = max(0.0, (0.30 - ny) / 0.30) * 0.14
        for x in range(W):
            nx = x / (W - 1)
            t = max(0.0, min(1.0, 0.15 * nx + 0.85 * ny))
            col = rgb_mid if t < 0.55 else lerp_rgb(rgb_mid, rgb_bot, (t - 0.55) / 0.45)
            if sheen > 0:
                col = lerp_rgb(col, rgb_top, sheen * (1.0 - 0.3 * nx))
            bpx[x, y] = (*col, 255)

    base = apply_app_dark_textures(base, rgb_thread, scale=4)

    out_pts = _wallet_pocket_polygon(sx, sy, "outline", py)
    seam_pts = _wallet_pocket_polygon(sx, sy, "seam", py)
    inner_pts = _wallet_pocket_polygon(sx, sy, "inner", py)

    # Mask pocket silhouette
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).polygon(out_pts, fill=255)
    base.putalpha(mask)

    # Cast soft, deeper drop shadow ABOVE the curved lip onto the cards tucked behind it
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(canvas, "RGBA")
    for off in range(20, 0, -2):
        sh_pts = [(x, y - off * 0.72) for (x, y) in out_pts if y < py + 38 * sy]
        if len(sh_pts) > 2:
            a = int(round(28 * (1 - off / 22)))
            sd.line(sh_pts, fill=(0, 0, 0, a), width=round(off * 1.0))

    canvas = Image.alpha_composite(canvas, base)
    draw = ImageDraw.Draw(canvas, "RGBA")

    # Subtle edge & top highlight along curved outline
    draw.line(out_pts + [out_pts[0]], fill=(*rgb_edge, 235), width=max(2, round(1.8 * ss)), joint="curve")
    top_lip = [(x, y + 1.5 * ss) for (x, y) in out_pts if y < py + 36 * sy]
    if len(top_lip) > 2:
        draw.line(top_lip, fill=(255, 255, 255, 30), width=ss, joint="curve")

    # Exact double dashed stitching following the bezier curve
    _draw_dashed_polygon(
        draw,
        seam_pts,
        color_rgba=(*rgb_thread, 192),
        width=max(2, round(1.35 * ss)),
        dash_len=5.4 * ss,
        gap_len=4.1 * ss,
    )
    _draw_dashed_polygon(
        draw,
        inner_pts,
        color_rgba=(*rgb_thread, 88),
        width=max(1, round(0.95 * ss)),
        dash_len=4.9 * ss,
        gap_len=4.5 * ss,
    )

    return canvas.resize((w, h + pad_top), Image.Resampling.LANCZOS)


def build_wallet_button_icons():
    """Export crisp white grip (2x3 dots) and plus icons matching PhysicalWallet."""
    s = 64
    # Grip icon
    gim = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    gd = ImageDraw.Draw(gim, "RGBA")
    col = (240, 241, 235, 255)
    for cx in (23, 41):
        for cy in (16, 32, 48):
            gd.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill=col)
    gim.save(os.path.join(OUT_DIR, "widget_icon_grip.png"), optimize=True)

    # Plus icon
    pim = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    pd = ImageDraw.Draw(pim, "RGBA")
    pd.rounded_rectangle([12, 27, 52, 37], radius=5, fill=col)
    pd.rounded_rectangle([27, 12, 37, 52], radius=5, fill=col)
    pim.save(os.path.join(OUT_DIR, "widget_icon_plus.png"), optimize=True)


def build_wallet_card_and_logo_drawables():
    """Export all 25 wallet card skins (no white outline, soft top depth shadow) and logos."""
    keys = []
    cw, ch, cr = 668, 128, 24
    sh_top = 18  # transparent top area holding soft drop shadow cast onto card behind
    total_h = ch + sh_top
    for fname in sorted(os.listdir(CARDS_DIR)):
        if not fname.endswith(".webp"):
            continue
        key = os.path.splitext(fname)[0]
        keys.append(key)

        src = Image.open(os.path.join(CARDS_DIR, fname)).convert("RGBA")
        crop_h = max(1, round(src.width * (ch / cw)))
        if crop_h <= src.height:
            y0 = (src.height - crop_h) // 4
            strip = src.crop((0, y0, src.width, y0 + crop_h))
        else:
            strip = src
        strip = strip.resize((cw, ch), Image.Resampling.LANCZOS)

        # Subtle dark scrim (slightly stronger on right so balances pop on bright card art like GoTyme)
        scrim = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
        sd = ImageDraw.Draw(scrim, "RGBA")
        for x in range(cw):
            nx = x / (cw - 1)
            a = round(54 + 68 * (nx ** 1.35))
            sd.line([(x, 0), (x, ch)], fill=(6, 12, 22, a))
        strip = Image.alpha_composite(strip, scrim)

        # Clean rounded mask — NO white outline
        mask = Image.new("L", (cw, ch), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, cw - 1, ch - 1], radius=cr, fill=255)
        strip.putalpha(mask)

        # Bake soft upward drop shadow so stacked cards show natural 3D depth
        canvas = Image.new("RGBA", (cw, total_h), (0, 0, 0, 0))
        sh = Image.new("RGBA", (cw, total_h), (0, 0, 0, 0))
        shd = ImageDraw.Draw(sh, "RGBA")
        for off in range(sh_top, 0, -2):
            a = int(round(36 * (1 - off / (sh_top + 2))))
            shd.rounded_rectangle(
                [4, sh_top - off, cw - 5, sh_top + 28],
                radius=cr,
                fill=(0, 0, 0, a),
            )
        canvas = Image.alpha_composite(canvas, sh)
        canvas.alpha_composite(strip, (0, sh_top))
        canvas.save(os.path.join(OUT_DIR, f"widget_card_{key}.png"), optimize=True)

        logo_path = os.path.join(LOGOS_DIR, f"{key}.webp")
        if os.path.exists(logo_path):
            lim = Image.open(logo_path).convert("RGBA")
            ls = 64
            lim = lim.resize((ls, ls), Image.Resampling.LANCZOS)
            lmask = Image.new("L", (ls, ls), 0)
            ImageDraw.Draw(lmask).rounded_rectangle([0, 0, ls - 1, ls - 1], radius=14, fill=255)
            lim.putalpha(lmask)
            lim.save(os.path.join(OUT_DIR, f"widget_logo_{key}.png"), optimize=True)

        wm_path = os.path.join(WORDMARKS_DIR, f"{key}.webp")
        if os.path.exists(wm_path):
            wim = Image.open(wm_path).convert("RGBA")
            r, g, b, a = wim.split()
            # Keep white on dark cards; tint dark charcoal on light Wise card
            if key == "wise":
                tint = (20, 32, 26)
            else:
                tint = (255, 255, 255)
            wim = Image.merge(
                "RGBA",
                (
                    Image.new("L", wim.size, tint[0]),
                    Image.new("L", wim.size, tint[1]),
                    Image.new("L", wim.size, tint[2]),
                    a,
                ),
            )
            wh = 56
            ww = max(1, round(wim.width * (wh / wim.height)))
            wim = wim.resize((ww, wh), Image.Resampling.LANCZOS)
            wim.save(os.path.join(OUT_DIR, f"widget_wordmark_{key}.png"), optimize=True)

    return keys


def build_wallets_stack_preview(wallet_back, wallet_pocket):
    white = (240, 241, 235, 255)
    thread = (183, 185, 182, 255)
    peso_path = "C:/Windows/Fonts/segoeuib.ttf"

    f_bold_16 = load_poppins("700Bold", "Poppins_700Bold.ttf", 16)
    f_med_17 = load_poppins("500Medium", "Poppins_500Medium.ttf", 17)
    f_bold_21 = load_poppins("700Bold", "Poppins_700Bold.ttf", 21)
    f_xbold_21 = load_poppins("800ExtraBold", "Poppins_800ExtraBold.ttf", 21)
    f_xbold_38 = load_poppins("800ExtraBold", "Poppins_800ExtraBold.ttf", 38)
    p_xbold_21 = ImageFont.truetype(peso_path, 20)
    p_xbold_38 = ImageFont.truetype(peso_path, 36)

    im = wallet_back.copy()
    samples = [
        ("bpi", "BPI Savings", "₱42,840.50", 6),
        ("cash", "Cash", "₱6,350.00", 64),
        ("gotyme", "GoTyme", "₱12,700.00", 122),
    ]
    for key, name, bal, y in samples:
        c_img = Image.open(os.path.join(OUT_DIR, f"widget_card_{key}.png")).convert("RGBA")
        im.alpha_composite(c_img, (36, y))
        row_cy = y + 18 + 27  # skip shadow top strip (18px) + center in roomy 54px strip
        wm_file = os.path.join(OUT_DIR, f"widget_wordmark_{key}.png")
        d = ImageDraw.Draw(im, "RGBA")
        if os.path.exists(wm_file):
            w_img = Image.open(wm_file).convert("RGBA")
            target_h = 30
            target_w = min(260, max(1, round(w_img.width * (target_h / w_img.height))))
            if target_w == 260:
                target_h = max(1, round(w_img.height * (target_w / w_img.width)))
            w_img = w_img.resize((target_w, target_h), Image.Resampling.LANCZOS)
            im.alpha_composite(w_img, (58, int(row_cy - target_h / 2)))
            d = ImageDraw.Draw(im, "RGBA")
        else:
            l_img = Image.open(os.path.join(OUT_DIR, f"widget_logo_{key}.png")).convert("RGBA")
            l_img = l_img.resize((32, 32), Image.Resampling.LANCZOS)
            im.alpha_composite(l_img, (56, row_cy - 16))
            d = ImageDraw.Draw(im, "RGBA")
            nb = d.textbbox((0, 0), name, font=f_bold_21)
            d.text((100, row_cy - (nb[3] - nb[1]) / 2 - nb[1]), name, font=f_bold_21, fill=white)
        bw = measure_mixed_text(d, bal, f_xbold_21, p_xbold_21)
        bb_bal = d.textbbox((0, 0), "8", font=f_xbold_21)
        draw_mixed_text(
            d,
            682 - bw,
            row_cy - (bb_bal[3] - bb_bal[1]) / 2 - bb_bal[1],
            bal,
            f_xbold_21,
            p_xbold_21,
            white,
            peso_y_offset=1,
        )

    # Taller curved front pocket matching live height(90) widget (no buttons, no monthly in/out)
    pocket = wallet_pocket.resize((740, 174), Image.Resampling.LANCZOS)
    pocket_y = 350 - pocket.height
    im.alpha_composite(pocket, (0, pocket_y))

    d = ImageDraw.Draw(im, "RGBA")
    draw_centered_text(d, 370, pocket_y + 56, "AVAILABLE FUNDS", f_bold_16, thread)
    draw_centered_mixed(d, 370, pocket_y + 98, "₱88,021.50", f_xbold_38, p_xbold_38, white, peso_y_offset=2)
    draw_centered_text(d, 370, pocket_y + 136, "5 cards", f_med_17, thread)

    im.save(os.path.join(OUT_DIR, "widget_preview_wallets_stack.png"), optimize=True)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    navy_card = None
    navy_sq_card = None
    navy_pill = None
    navy_sq_pill = None
    navy_wallet_back = None
    navy_wallet_pocket = None

    for fid, c_top, c_mid, c_bot, c_edge, c_thread in LEATHER_FINISHES:
        card = build_card(740, 350, 48, c_top, c_mid, c_bot, c_edge, c_thread)
        card.save(os.path.join(OUT_DIR, f"widget_leather_{fid}.png"), optimize=True)

        sq_card = build_card(370, 370, 48, c_top, c_mid, c_bot, c_edge, c_thread)
        sq_card.save(os.path.join(OUT_DIR, f"widget_leather_sq_{fid}.png"), optimize=True)

        wback = build_wallet_back(740, 350, 44, c_top, c_mid, c_bot, c_edge, c_thread)
        wback.save(os.path.join(OUT_DIR, f"widget_wallet_back_{fid}.png"), optimize=True)

        wpocket = build_wallet_pocket(740, 140, c_top, c_mid, c_bot, c_edge, c_thread)
        wpocket.save(os.path.join(OUT_DIR, f"widget_wallet_pocket_{fid}.png"), optimize=True)

        pill = build_pill_dark(426, 126, 39, c_mid, c_bot, c_edge, c_thread)
        pill.save(os.path.join(OUT_DIR, f"widget_pill_{fid}.png"), optimize=True)

        sq_pill = build_pill_dark(192, 120, 39, c_mid, c_bot, c_edge, c_thread)
        sq_pill.save(os.path.join(OUT_DIR, f"widget_pill_sq_{fid}.png"), optimize=True)

        if fid == "black":
            navy_card, navy_sq_card, navy_pill, navy_sq_pill = (
                card,
                sq_card,
                pill,
                sq_pill,
            )
            navy_wallet_back, navy_wallet_pocket = wback, wpocket

    build_wallet_button_icons()
    build_unified_widget_icons()
    light_pill = build_pill_light(426, 126, 39)
    light_pill.save(os.path.join(OUT_DIR, "widget_pill_light.png"), optimize=True)

    sq_light_pill = build_pill_light(192, 120, 39)
    sq_light_pill.save(os.path.join(OUT_DIR, "widget_pill_sq_light.png"), optimize=True)

    tw, th = build_pitaka_title_drawable()
    title_img = Image.open(os.path.join(OUT_DIR, "widget_pitaka_title.png")).convert("RGBA")
    build_previews(
        navy_card,
        navy_sq_card,
        light_pill,
        navy_pill,
        sq_light_pill,
        navy_sq_pill,
        title_img,
    )
    keys = build_wallet_card_and_logo_drawables()
    build_wallets_stack_preview(navy_wallet_back, navy_wallet_pocket)
    print(f"Generated widget drawables + physical wallet parts + {len(keys)} cards/logos + 5 previews (title {tw}x{th}) in {OUT_DIR}")


if __name__ == "__main__":
    main()
