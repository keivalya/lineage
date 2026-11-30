import numpy as np

from lineage_reels.primitives.arm import RobotArm


def test_ik_reaches_the_target_and_links_keep_their_length():
    arm = RobotArm(base=(0.2, -1.0, 0.0))
    for target in [(1.2, 0.3, 0.2), (0.4, -0.2, 0.6), (-0.5, 0.8, 0.1)]:
        q = arm.ik(target)
        joints = arm.fk(q)
        assert np.allclose(joints[-1], target, atol=1e-6)
        lengths = [np.linalg.norm(b - a) for a, b in zip(joints, joints[1:])]
        assert np.allclose(lengths, arm.lengths[1:], atol=1e-6)
        assert joints[-1][2] < joints[-2][2]  # the hand points down
