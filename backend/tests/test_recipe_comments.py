from app.models import Recipe, User
from tests.conftest import auth_headers


def _create_user_and_recipe(db_session, username="chef_test", email="chef@example.com"):
    user = User(
        email=email,
        username=username,
        hashed_password="hash",
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    recipe = Recipe(
        author_id=user.id,
        title="Spicy Garlic Noodles",
        description="Delicious quick noodles",
        cuisine="Asian",
        meal_type="dinner",
        difficulty="easy",
        prep_time_mins=5,
        cook_time_mins=10,
        servings=2,
    )
    db_session.add(recipe)
    db_session.commit()
    db_session.refresh(recipe)
    return user, recipe


def test_list_create_and_delete_recipe_comments(client, db_session):
    _, recipe = _create_user_and_recipe(db_session)
    headers_a = auth_headers(client, email="commenter_a@example.com", username="commenter_a")
    headers_b = auth_headers(client, email="commenter_b@example.com", username="commenter_b")

    # Initially empty
    res = client.get(f"/api/v1/recipes/{recipe.id}/comments")
    assert res.status_code == 200
    assert res.json() == []

    # Unauthenticated comment creation fails with 401
    res_unauth = client.post(
        f"/api/v1/recipes/{recipe.id}/comments",
        json={"content": "Looks amazing!"},
    )
    assert res_unauth.status_code == 401

    # Whitespace-only comment fails validation with 422
    res_blank = client.post(
        f"/api/v1/recipes/{recipe.id}/comments",
        json={"content": "   "},
        headers=headers_a,
    )
    assert res_blank.status_code == 422

    # User A creates a comment
    res_post = client.post(
        f"/api/v1/recipes/{recipe.id}/comments",
        json={"content": "Added extra chili oil and it was fantastic!"},
        headers=headers_a,
    )
    assert res_post.status_code == 201
    created = res_post.json()
    assert created["content"] == "Added extra chili oil and it was fantastic!"
    assert created["username"] == "commenter_a"
    assert created["recipe_id"] == recipe.id

    # Comment appears in list
    res_list = client.get(f"/api/v1/recipes/{recipe.id}/comments")
    assert res_list.status_code == 200
    assert len(res_list.json()) == 1
    assert res_list.json()[0]["id"] == created["id"]

    # User B cannot delete User A's comment
    res_forbidden = client.delete(
        f"/api/v1/recipes/{recipe.id}/comments/{created['id']}",
        headers=headers_b,
    )
    assert res_forbidden.status_code == 403

    # User A can delete their own comment
    res_del = client.delete(
        f"/api/v1/recipes/{recipe.id}/comments/{created['id']}",
        headers=headers_a,
    )
    assert res_del.status_code == 204

    # Comment is gone
    res_after = client.get(f"/api/v1/recipes/{recipe.id}/comments")
    assert res_after.status_code == 200
    assert res_after.json() == []
