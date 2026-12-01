from app.models import Recipe, User, UserFollow
from tests.conftest import auth_headers


def _create_chef_and_recipes(db_session, username="chef_test", email="chef@example.com"):
    chef = User(
        email=email,
        username=username,
        hashed_password="hash",
        bio="Italian pasta enthusiast",
        culinary_preferences=["Italian", "Baking"],
        is_active=True,
    )
    db_session.add(chef)
    db_session.commit()
    db_session.refresh(chef)

    r1 = Recipe(
        author_id=chef.id,
        title="Handmade Tagliatelle",
        description="Fresh egg pasta",
        cuisine="Italian",
        meal_type="dinner",
        difficulty="medium",
        prep_time_mins=20,
        cook_time_mins=15,
        servings=4,
    )
    r2 = Recipe(
        author_id=chef.id,
        title="Focaccia Bread",
        description="Crispy olive oil bread",
        cuisine="Italian",
        meal_type="dinner",
        difficulty="easy",
        prep_time_mins=15,
        cook_time_mins=25,
        servings=6,
    )
    db_session.add_all([r1, r2])
    db_session.commit()
    return chef


def test_public_profile_includes_follow_metrics_and_viewer_status(client, db_session):
    chef = _create_chef_and_recipes(db_session, username="chef_marina", email="marina@example.com")
    viewer_headers = auth_headers(client, email="viewer@example.com", username="viewer")
    viewer = db_session.query(User).filter_by(username="viewer").one()

    # Unauthenticated lookup returns zero follow counts and is_following=False
    res_anon = client.get("/api/v1/users/chef_marina")
    assert res_anon.status_code == 200
    data_anon = res_anon.json()
    assert data_anon["username"] == "chef_marina"
    assert data_anon["followers_count"] == 0
    assert data_anon["following_count"] == 0
    assert data_anon["is_following"] is False

    # Viewer follows chef_marina
    db_session.add(UserFollow(follower_id=viewer.id, following_id=chef.id))
    db_session.commit()

    # Authenticated lookup accurately reflects is_following=True and updated follower count
    res_auth = client.get("/api/v1/users/chef_marina", headers=viewer_headers)
    assert res_auth.status_code == 200
    data_auth = res_auth.json()
    assert data_auth["followers_count"] == 1
    assert data_auth["is_following"] is True

    # Unknown user returns 404
    res_missing = client.get("/api/v1/users/nobody_here")
    assert res_missing.status_code == 404


def test_get_user_recipes_returns_published_recipes_only(client, db_session):
    _create_chef_and_recipes(db_session, username="chef_marina", email="marina@example.com")
    other = User(email="other@example.com", username="other_chef", hashed_password="hash", is_active=True)
    db_session.add(other)
    db_session.commit()
    db_session.refresh(other)

    db_session.add(
        Recipe(
            author_id=other.id,
            title="Unrelated Curry",
            cuisine="Indian",
            meal_type="dinner",
            difficulty="easy",
            prep_time_mins=10,
            cook_time_mins=20,
            servings=2,
        )
    )
    db_session.commit()

    res = client.get("/api/v1/users/CHEF_MARINA/recipes")
    assert res.status_code == 200
    titles = [item["title"] for item in res.json()]
    assert set(titles) == {"Handmade Tagliatelle", "Focaccia Bread"}
    assert "Unrelated Curry" not in titles

    res_missing = client.get("/api/v1/users/unknown_user/recipes")
    assert res_missing.status_code == 404
