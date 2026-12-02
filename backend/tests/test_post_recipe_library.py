"""A post attachment library contains only the caller's created or saved recipes."""
from app.models import Recipe, SavedRecipe, User
from tests.conftest import auth_headers


def test_attachment_library_is_private_deduplicated_and_preserves_created_only_default(
    client, db_session,
):
    headers = auth_headers(client)
    other_headers = auth_headers(client, email="other@example.com", username="other")
    owner = db_session.query(User).filter_by(username="ana").one()
    other = db_session.query(User).filter_by(username="other").one()
    own = Recipe(author_id=owner.id, title="My pasta")
    saved = Recipe(author_id=other.id, title="Saved soup")
    unrelated = Recipe(author_id=other.id, title="Not in my library")
    db_session.add_all([own, saved, unrelated])
    db_session.flush()
    # Saving your own recipe must not duplicate it; another account's saves are private.
    db_session.add_all([
        SavedRecipe(user_id=owner.id, recipe_id=own.id),
        SavedRecipe(user_id=owner.id, recipe_id=saved.id),
        SavedRecipe(user_id=other.id, recipe_id=unrelated.id),
    ])
    db_session.commit()
    default = client.get("/api/v1/recipes/my-recipes", headers=headers)
    assert default.status_code == 200
    assert [item["id"] for item in default.json()] == [own.id]
    response = client.get("/api/v1/recipes/my-recipes?include_saved=true", headers=headers)
    assert response.status_code == 200
    ids = [item["id"] for item in response.json()]
    assert set(ids) == {own.id, saved.id} and len(ids) == 2
    pages = [client.get(f"/api/v1/recipes/my-recipes?include_saved=true&limit=1&offset={i}",
                        headers=headers).json()[0]["id"] for i in range(2)]
    assert pages == ids
    # A user's saved recipe must not appear for another user who never created/saved it.
    theirs = client.get("/api/v1/recipes/my-recipes?include_saved=true", headers=other_headers)
    assert own.id not in [item["id"] for item in theirs.json()]


def test_attachment_library_requires_login(client):
    assert client.get("/api/v1/recipes/my-recipes?include_saved=true").status_code == 401
