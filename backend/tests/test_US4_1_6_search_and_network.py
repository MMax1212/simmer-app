import pytest
from sqlalchemy import select
from app.core.security import hash_password
from app.models import User, UserFollow
from tests.conftest import auth_headers


def _create_user(db, email: str, username: str, is_active: bool = True) -> User:
    user = User(
        email=email,
        username=username,
        hashed_password=hash_password("password123"),
        role="user",
        is_active=is_active,
        bio=f"Bio for {username}",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def _follow(db, follower_id: int, following_id: int):
    follow = UserFollow(follower_id=follower_id, following_id=following_id)
    db.add(follow)
    db.commit()


# --- US4.1.6: Pytest Suite for Friend Search & Network ---

def test_search_accuracy_prefix_containment_and_boundaries(client, db_session):
    """Verifies prefix matching strictly enforces start-of-string prefix containment."""
    _create_user(db_session, "chef_alpha@example.com", "chef_alpha")
    _create_user(db_session, "chef_beta@example.com", "chef_beta")
    _create_user(db_session, "sous_chef@example.com", "sous_chef")
    _create_user(db_session, "pastrychef@example.com", "pastrychef")

    # Search for "chef" - should match chef_alpha and chef_beta, but NOT sous_chef or pastrychef
    res = client.get("/api/v1/users/search?q=chef")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] == 2
    usernames = [u["username"] for u in data["items"]]
    assert usernames == ["chef_alpha", "chef_beta"]


def test_search_case_insensitivity_and_whitespace_trimming(client, db_session):
    """Verifies search handles leading/trailing whitespace and mixed case query strings."""
    _create_user(db_session, "baker_bob@example.com", "baker_bob")

    # Uppercase
    res_upper = client.get("/api/v1/users/search?q=BAKER")
    assert res_upper.status_code == 200
    assert len(res_upper.json()["items"]) == 1
    assert res_upper.json()["items"][0]["username"] == "baker_bob"

    # Whitespace padding
    res_padded = client.get("/api/v1/users/search?q=%20%20baker%20%20")
    assert res_padded.status_code == 200
    assert len(res_padded.json()["items"]) == 1
    assert res_padded.json()["items"][0]["username"] == "baker_bob"


def test_search_self_exclusion_when_authenticated(client, db_session):
    """Verifies logged-in users are excluded from their own search results, but visible to guests."""
    headers = auth_headers(client, "chef_sam@example.com", "chef_sam")
    sam = db_session.scalar(select(User).where(User.username == "chef_sam"))
    _create_user(db_session, "chef_sally@example.com", "chef_sally")

    # 1. Authenticated as chef_sam: searching for "chef_s" should return chef_sally, NOT chef_sam
    res_auth = client.get("/api/v1/users/search?q=chef_s", headers=headers)
    assert res_auth.status_code == 200
    auth_data = res_auth.json()
    auth_usernames = [u["username"] for u in auth_data["items"]]
    assert "chef_sam" not in auth_usernames
    assert "chef_sally" in auth_usernames

    # 2. Unauthenticated guest: searching for "chef_s" returns both
    res_guest = client.get("/api/v1/users/search?q=chef_s")
    assert res_guest.status_code == 200
    guest_usernames = [u["username"] for u in res_guest.json()["items"]]
    assert "chef_sam" in guest_usernames
    assert "chef_sally" in guest_usernames


def test_search_excludes_deactivated_accounts(client, db_session):
    """Verifies deactivated users are never returned in search results."""
    _create_user(db_session, "active_user@example.com", "active_user", is_active=True)
    _create_user(db_session, "active_inactive@example.com", "active_inactive", is_active=False)

    res = client.get("/api/v1/users/search?q=active")
    assert res.status_code == 200
    usernames = [u["username"] for u in res.json()["items"]]
    assert "active_user" in usernames
    assert "active_inactive" not in usernames


def test_search_and_suggested_follow_state_and_count_synchronization(client, db_session):
    """Verifies is_following, followers_count, and following_count are accurate and synchronized."""
    headers = auth_headers(client, "viewer@example.com", "viewer")
    viewer = db_session.scalar(select(User).where(User.username == "viewer"))
    target_a = _create_user(db_session, "target_a@example.com", "target_a")
    target_b = _create_user(db_session, "target_b@example.com", "target_b")
    extra_fan = _create_user(db_session, "extra_fan@example.com", "extra_fan")

    # Viewer follows target_a
    _follow(db_session, viewer.id, target_a.id)
    # Extra fan follows target_a and target_b
    _follow(db_session, extra_fan.id, target_a.id)
    _follow(db_session, extra_fan.id, target_b.id)
    # target_a follows target_b
    _follow(db_session, target_a.id, target_b.id)

    # Search endpoint checks
    res = client.get("/api/v1/users/search?q=target", headers=headers)
    assert res.status_code == 200
    items = {u["username"]: u for u in res.json()["items"]}

    # target_a: viewer follows them -> is_following=True, 2 followers (viewer, extra_fan), following 1 (target_b)
    assert items["target_a"]["is_following"] is True
    assert items["target_a"]["followers_count"] == 2
    assert items["target_a"]["following_count"] == 1

    # target_b: viewer does not follow them -> is_following=False, 2 followers (extra_fan, target_a), following 0
    assert items["target_b"]["is_following"] is False
    assert items["target_b"]["followers_count"] == 2
    assert items["target_b"]["following_count"] == 0


def test_search_pagination_boundary_conditions(client, db_session):
    """Verifies pagination slicing and empty offset boundaries."""
    for i in range(5):
        _create_user(db_session, f"page_cook_{i}@example.com", f"page_cook_{i}")

    # Limit = 2, Offset = 0
    res1 = client.get("/api/v1/users/search?q=page_cook&limit=2&offset=0")
    assert res1.status_code == 200
    data1 = res1.json()
    assert data1["total"] == 5
    assert len(data1["items"]) == 2
    assert [u["username"] for u in data1["items"]] == ["page_cook_0", "page_cook_1"]

    # Limit = 2, Offset = 4
    res2 = client.get("/api/v1/users/search?q=page_cook&limit=2&offset=4")
    assert res2.status_code == 200
    data2 = res2.json()
    assert len(data2["items"]) == 1
    assert data2["items"][0]["username"] == "page_cook_4"

    # Offset beyond total count returns items=[]
    res3 = client.get("/api/v1/users/search?q=page_cook&limit=2&offset=10")
    assert res3.status_code == 200
    assert res3.json()["items"] == []
    assert res3.json()["total"] == 5
