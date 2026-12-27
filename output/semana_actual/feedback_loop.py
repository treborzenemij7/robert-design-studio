#!/usr/bin/env python3
"""
Step 6 Feedback Loop (24h post-publication)
Ingests 24h views / saves / shares / completion metrics across
Instagram Reels, YouTube Shorts and TikTok and updates ./data/metrics_weights.json
so winning angles, hooks, visual structures and CTAs get prioritized next week.
"""
import json, sys, datetime

import os
WEIGHTS_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../data/metrics_weights.json"))


def compute_score(metrics):
    """Weighted engagement score per platform (views + saves*12 + shares*15 + retention bonus)."""
    views = max(0, metrics.get("views_24h", 0))
    saves = max(0, metrics.get("saves_24h", 0))
    shares = max(0, metrics.get("shares_24h", 0))
    ret = max(0.0, min(1.0, metrics.get("avg_retention_pct", 50.0) / 100.0))
    return (views + saves * 12 + shares * 15) * (0.6 + 0.8 * ret)


def update_weights(report_json_path):
    with open(WEIGHTS_PATH, encoding="utf-8") as f:
        data = json.load(f)
    with open(report_json_path, encoding="utf-8") as f:
        report = json.load(f)

    # report format: {"video_id": "video_01", "metadata_path": "...", "platforms": {"instagram_reels": {...}, "youtube_shorts": {...}, "tiktok": {...}}}
    with open(report["metadata_path"], encoding="utf-8") as f:
        meta = json.load(f)

    scores = [compute_score(m) for m in report["platforms"].values()]
    avg_score = sum(scores) / max(1, len(scores))

    # Compare against rolling history mean (default baseline = 1000)
    prev_scores = [h["composite_score"] for h in data.get("history", [])]
    baseline = sum(prev_scores) / len(prev_scores) if prev_scores else 1000.0
    ratio = max(0.5, min(2.0, avg_score / max(1.0, baseline)))

    alpha = 0.25  # smooth EMA update so one outlier doesn't destabilize weights
    mapping = [
        ("angles", meta["angulo_key"]),
        ("hook_patterns", meta["hook_key"]),
        ("visual_structures", meta["visual_key"]),
        ("cta_types", meta["cta_key"]),
    ]
    for group, key in mapping:
        cur = data["weights"][group].get(key, 1.0)
        data["weights"][group][key] = round((1 - alpha) * cur + alpha * ratio, 3)

    data["history"].append({
        "video_id": report["video_id"],
        "recorded_at": datetime.datetime.utcnow().isoformat() + "Z",
        "angulo": meta["angulo_key"],
        "hook": meta["hook_key"],
        "visual": meta["visual_key"],
        "cta": meta["cta_key"],
        "platforms": report["platforms"],
        "composite_score": round(avg_score, 1),
        "ratio_vs_baseline": round(ratio, 3),
    })
    data["updated_at"] = datetime.datetime.utcnow().isoformat() + "Z"

    with open(WEIGHTS_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print(f"Updated {WEIGHTS_PATH} for {report['video_id']} (ratio={ratio:.3f})")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Uso: python3 feedback_loop.py <reporte_24h.json>")
        sys.exit(1)
    update_weights(sys.argv[1])
