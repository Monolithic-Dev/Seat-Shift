from seatshift.domain.models import Assignment, Candidate, Guest, Seat, Snapshot, Table
from seatshift.verification.checker import canonical_digest, verify


def snapshot() -> Snapshot:
    return Snapshot((Table("t1", 2),), (Seat("s1", "t1"), Seat("s2", "t1")), (Guest("g1"),))


def test_verifier_accepts_valid_candidate() -> None:
    assignment = Assignment((("g1", "s1"),))
    candidate = Candidate(assignment, 0, 0, canonical_digest(assignment))
    assert verify(snapshot(), candidate) == ()


def test_verifier_rejects_digest_and_score_tampering() -> None:
    assignment = Assignment((("g1", "s1"),))
    candidate = Candidate(assignment, 1, 0, "tampered")
    errors = verify(snapshot(), candidate)
    assert "candidate digest mismatch" in errors
    assert "movement score mismatch" in errors

