from lineage_reels.pipeline import storyboard, timing


def _plan():
    return storyboard.load("diffusion-policy")


def test_planned_timing_covers_the_narration_in_order():
    plan = _plan()
    t = timing.build(plan)
    assert plan.errors == []
    assert t["mode"] == "planned"
    assert " ".join(c["text"] for c in t["cues"]) == " ".join(plan.storyboard["narration"].split())
    starts = [c["start"] for c in t["cues"]]
    assert starts == sorted(starts)
    assert t["cues"][0]["start"] == 0.0


def test_measured_timing_follows_the_clip_lengths():
    plan = _plan()
    voice = {"voice": "test", "speed": 1.0, "model": "m", "model_sha256": "x", "scenes": {}}
    for s in plan.storyboard["scenes"]:
        n = len(s["caption_cues"])
        spans = [(i * 1.2, i * 1.2 + 1.0) for i in range(n)]
        voice["scenes"][s["id"]] = {"path": f"/tmp/{s['id']}.wav", "duration": n * 1.2, "cues": spans, "split": "pauses"}
    t = timing.build(plan, voice)
    assert t["mode"] == "measured"
    for w in t["scenes"]:
        assert w["voice_start"] >= w["start"]
        cues = [c for c in t["cues"] if c["scene"] == w["id"]]
        assert abs(cues[0]["start"] - w["voice_start"]) < 1e-6  # caption appears with the first word
        assert all(w["start"] <= c["start"] < c["end"] <= w["end"] for c in cues)


def test_vtt_and_srt_are_well_formed():
    t = timing.build(_plan())
    vtt, srt = timing.to_vtt(t), timing.to_srt(t)
    assert vtt.startswith("WEBVTT\n")
    assert "00:00:00.000 --> " in vtt
    assert "00:00:00,000 --> " in srt
    assert vtt.count(" --> ") == srt.count(" --> ") == len(t["cues"])
