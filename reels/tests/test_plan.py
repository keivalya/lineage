import copy

from lineage_reels.pipeline import storyboard


def test_diffusion_policy_plan_is_clean():
    plan = storyboard.load("diffusion-policy")
    assert plan.errors == []


def test_every_spoken_scene_cites_the_ledger():
    plan = storyboard.load("diffusion-policy")
    claims = plan.claims
    for scene in plan.storyboard["scenes"]:
        for cid in scene["claim_ids"]:
            assert cid in claims
    assert plan.storyboard["key_result"]["claim_id"] in claims


def test_cross_checks_catch_editorial_errors():
    plan = storyboard.load("diffusion-policy")
    broken = copy.deepcopy(plan)
    broken.errors = []
    broken.storyboard["scenes"][1]["start"] += 0.5  # gap between hook and problem
    broken.storyboard["scenes"][2]["caption_cues"][0] = "Something else entirely."
    broken.evidence["claims"][0]["supporting_excerpt"] = " ".join(["word"] * 16)
    storyboard._cross_check(broken)
    text = "\n".join(broken.errors)
    assert "gap or overlap" in text
    assert "caption_cues do not reproduce" in text
    assert "excerpt longer than 15 words" in text
