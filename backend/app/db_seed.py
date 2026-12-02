"""Idempotent demo seed script for custom users, recipes, and community posts."""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models import (
    Ingredient,
    Post,
    PostComment,
    PostLike,
    Recipe,
    RecipeStep,
    RecipeTool,
    Tag,
    User,
    UserFollow,
)

DEMO_PASSWORD = "password123"

DEMO_USERS = [
    {
        "username": "chef_elena",
        "email": "elena@simmer.demo",
        "bio": "Mediterranean & rustic Italian home cook. Fresh herbs and olive oil everything.",
        "culinary_preferences": ["Italian", "Mediterranean", "vegetarian"],
    },
    {
        "username": "chef_kenji",
        "email": "kenji@simmer.demo",
        "bio": "Weeknight ramen, miso glazes, and 20-minute comfort bowls.",
        "culinary_preferences": ["Japanese", "Asian", "Quick & Easy"],
    },
    {
        "username": "chef_mateo",
        "email": "mateo@simmer.demo",
        "bio": "Street tacos, smoky salsas, and Sunday meal-prep enthusiast.",
        "culinary_preferences": ["Mexican", "gluten-free", "dairy-free"],
    },
    {
        "username": "chef_priya",
        "email": "priya@simmer.demo",
        "bio": "Plant-forward Indian curries, spiced lentils, and one-pot dinners.",
        "culinary_preferences": ["Indian", "vegan", "gluten-free"],
    },
]

DEMO_RECIPES = [
    {
        "author": "chef_elena",
        "title": "Creamy Garlic Tuscan Pasta",
        "description": "Silky sun-dried tomato and spinach pasta ready in 20 minutes.",
        "cuisine": "Italian",
        "meal_type": "dinner",
        "difficulty": "easy",
        "prep_time_mins": 5,
        "cook_time_mins": 15,
        "servings": 4,
        "image_url": "https://images.unsplash.com/photo-1621996346565-e3d6d226e81c?auto=format&fit=crop&w=900&q=80",
        "tags": ["#quick", "#easy", "#date-night", "#ezmeals"],
        "tools": ["Large skillet", "Stockpot"],
        "ingredients": [
            {"name": "penne pasta", "amount": 400, "unit": "g"},
            {"name": "garlic", "amount": 4, "unit": "count"},
            {"name": "olive oil", "amount": 2, "unit": "tbsp"},
            {"name": "baby spinach", "amount": 2, "unit": "cup"},
            {"name": "parmesan cheese", "amount": 1, "unit": "cup"},
        ],
        "steps": [
            "Boil salted water in a stockpot and cook penne until al dente.",
            "Saute minced garlic in olive oil over medium heat for 1 minute.",
            "Toss cooked pasta, spinach, and parmesan together with a splash of pasta water.",
        ],
    },
    {
        "author": "chef_kenji",
        "title": "15-Minute Miso Butter Ramen",
        "description": "Rich savory miso broth topped with soft-boiled egg and scallions.",
        "cuisine": "Japanese",
        "meal_type": "dinner",
        "difficulty": "easy",
        "prep_time_mins": 5,
        "cook_time_mins": 10,
        "servings": 2,
        "image_url": "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=80",
        "tags": ["#quick", "#comfort-food", "#under-30-mins", "#ezmeals"],
        "tools": ["Saucepan", "Ramen bowls"],
        "ingredients": [
            {"name": "ramen noodles", "amount": 200, "unit": "g"},
            {"name": "garlic", "amount": 2, "unit": "count"},
            {"name": "miso paste", "amount": 2, "unit": "tbsp"},
            {"name": "butter", "amount": 1, "unit": "tbsp"},
            {"name": "green onion", "amount": 3, "unit": "count"},
        ],
        "steps": [
            "Simmer broth with minced garlic and whisk in miso paste.",
            "Boil ramen noodles for 3 minutes until tender.",
            "Top bowls with butter, sliced green onion, and serve hot.",
        ],
    },
    {
        "author": "chef_mateo",
        "title": "Charred Street Corn Chicken Tacos",
        "description": "Juicy spiced chicken thighs with charred corn and lime crema.",
        "cuisine": "Mexican",
        "meal_type": "dinner",
        "difficulty": "medium",
        "prep_time_mins": 15,
        "cook_time_mins": 15,
        "servings": 4,
        "image_url": "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=900&q=80",
        "tags": ["#gluten-free", "#meal-prep", "#quick-dinner"],
        "tools": ["Cast iron skillet", "Tongs"],
        "ingredients": [
            {"name": "chicken breast", "amount": 500, "unit": "g"},
            {"name": "corn tortillas", "amount": 8, "unit": "count"},
            {"name": "yellow onion", "amount": 1, "unit": "count"},
            {"name": "lime", "amount": 2, "unit": "count"},
            {"name": "olive oil", "amount": 1, "unit": "tbsp"},
        ],
        "steps": [
            "Season chicken and sear in hot skillet until cooked through.",
            "Warm corn tortillas over open flame or dry pan.",
            "Assemble tacos with diced onion and fresh lime juice.",
        ],
    },
    {
        "author": "chef_priya",
        "title": "Coconut Chickpea & Spinach Curry",
        "description": "Creamy, plant-based one-pot curry packed with warming spices.",
        "cuisine": "Indian",
        "meal_type": "dinner",
        "difficulty": "easy",
        "prep_time_mins": 10,
        "cook_time_mins": 20,
        "servings": 4,
        "image_url": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=80",
        "tags": ["#vegan", "#gluten-free", "#healthy", "#onepot", "#mealprep"],
        "tools": ["Dutch oven"],
        "ingredients": [
            {"name": "chickpeas", "amount": 400, "unit": "g"},
            {"name": "coconut milk", "amount": 400, "unit": "ml"},
            {"name": "yellow onion", "amount": 1, "unit": "count"},
            {"name": "garlic", "amount": 3, "unit": "count"},
            {"name": "baby spinach", "amount": 2, "unit": "cup"},
        ],
        "steps": [
            "Saute chopped onion and garlic in a Dutch oven until fragrant.",
            "Stir in chickpeas and coconut milk and simmer for 15 minutes.",
            "Fold in baby spinach until wilted and serve over rice.",
        ],
    },
    {
        "author": "chef_elena",
        "title": "Mediterranean Lemon Herb Quinoa Bowl",
        "description": "Bright meal-prep bowl with cucumber, tomatoes, and lemon vinaigrette.",
        "cuisine": "Mediterranean",
        "meal_type": "lunch",
        "difficulty": "easy",
        "prep_time_mins": 10,
        "cook_time_mins": 15,
        "servings": 2,
        "image_url": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80",
        "tags": ["#vegan", "#healthy", "#mealprep", "#under-30-mins"],
        "tools": ["Saucepan", "Mixing bowl"],
        "ingredients": [
            {"name": "quinoa", "amount": 1, "unit": "cup"},
            {"name": "cucumber", "amount": 1, "unit": "count"},
            {"name": "cherry tomatoes", "amount": 1, "unit": "cup"},
            {"name": "olive oil", "amount": 2, "unit": "tbsp"},
            {"name": "lemon", "amount": 1, "unit": "count"},
        ],
        "steps": [
            "Cook quinoa in water for 15 minutes and let cool slightly.",
            "Dice cucumber and halve cherry tomatoes.",
            "Whisk olive oil and lemon juice, then toss everything together.",
        ],
    },
]

DEMO_POSTS = [
    {
        "author": "chef_elena",
        "recipe_title": "Creamy Garlic Tuscan Pasta",
        "caption": "20-minute weeknight Tuscan pasta — zero leftovers in this house!",
        "image_url": "https://images.unsplash.com/photo-1621996346565-e3d6d226e81c?auto=format&fit=crop&w=900&q=80",
        "likes_from": ["chef_kenji", "chef_mateo", "chef_priya"],
        "comment": ("chef_kenji", "The garlic + spinach combo looks amazing!"),
    },
    {
        "author": "chef_kenji",
        "recipe_title": "15-Minute Miso Butter Ramen",
        "caption": "Late-night miso butter ramen hit the spot in 15 minutes flat.",
        "image_url": "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=80",
        "likes_from": ["chef_elena", "chef_priya"],
        "comment": ("chef_elena", "Adding a pat of butter to miso broth is pure genius."),
    },
    {
        "author": "chef_mateo",
        "recipe_title": "Charred Street Corn Chicken Tacos",
        "caption": "Taco Tuesday prep complete! Charred corn + lime crema.",
        "image_url": "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=900&q=80",
        "likes_from": ["chef_elena", "chef_kenji"],
        "comment": ("chef_priya", "Saving this for Friday night!"),
    },
    {
        "author": "chef_priya",
        "recipe_title": "Coconut Chickpea & Spinach Curry",
        "caption": "One-pot coconut chickpea curry ready for lunches all week.",
        "image_url": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=80",
        "likes_from": ["chef_elena", "chef_kenji", "chef_mateo"],
        "comment": ("chef_mateo", "Added this straight to my grocery checklist!"),
    },
]


def _get_or_create_tag(db: Session, name: str) -> Tag:
    norm = name.strip().lower()
    if not norm.startswith("#"):
        norm = f"#{norm}"
    tag = db.scalar(select(Tag).where(Tag.name == norm))
    if tag is None:
        tag = Tag(name=norm)
        db.add(tag)
        db.flush()
    return tag


def seed_demo_data(db: Session) -> dict[str, int]:
    """Insert custom demo users, recipes, posts, follows, likes, and comments idempotently."""
    created_users = 0
    created_recipes = 0
    created_posts = 0

    users_by_name: dict[str, User] = {}
    pw_hash = hash_password(DEMO_PASSWORD)

    for u_data in DEMO_USERS:
        user = db.scalar(select(User).where(User.username == u_data["username"]))
        if user is None:
            user = User(
                username=u_data["username"],
                email=u_data["email"],
                hashed_password=pw_hash,
                bio=u_data["bio"],
                culinary_preferences=u_data["culinary_preferences"],
            )
            db.add(user)
            db.flush()
            created_users += 1
        users_by_name[user.username] = user

    # Wire mutual follows between demo chefs so feeds & suggested cooks look natural
    follow_pairs = [
        ("chef_elena", "chef_kenji"),
        ("chef_elena", "chef_priya"),
        ("chef_kenji", "chef_mateo"),
        ("chef_mateo", "chef_elena"),
        ("chef_priya", "chef_kenji"),
    ]
    for follower_name, followed_name in follow_pairs:
        f_id = users_by_name[follower_name].id
        t_id = users_by_name[followed_name].id
        exists = db.scalar(
            select(UserFollow).where(
                UserFollow.follower_id == f_id,
                UserFollow.following_id == t_id,
            )
        )
        if exists is None:
            db.add(UserFollow(follower_id=f_id, following_id=t_id))

    recipes_by_title: dict[str, Recipe] = {}
    for r_data in DEMO_RECIPES:
        recipe = db.scalar(select(Recipe).where(Recipe.title == r_data["title"]))
        if recipe is None:
            author = users_by_name[r_data["author"]]
            recipe = Recipe(
                author_id=author.id,
                title=r_data["title"],
                description=r_data["description"],
                cuisine=r_data["cuisine"],
                meal_type=r_data["meal_type"],
                difficulty=r_data["difficulty"],
                prep_time_mins=r_data["prep_time_mins"],
                cook_time_mins=r_data["cook_time_mins"],
                servings=r_data["servings"],
                image_url=r_data["image_url"],
            )
            recipe.tags = [_get_or_create_tag(db, t) for t in r_data["tags"]]
            recipe.tool_rows = [RecipeTool(name=t) for t in r_data["tools"]]
            recipe.ingredients = [Ingredient(**ing) for ing in r_data["ingredients"]]
            recipe.steps = [
                RecipeStep(step_number=idx, instruction=text)
                for idx, text in enumerate(r_data["steps"], start=1)
            ]
            db.add(recipe)
            db.flush()
            created_recipes += 1
        recipes_by_title[recipe.title] = recipe

    for p_data in DEMO_POSTS:
        post = db.scalar(select(Post).where(Post.caption == p_data["caption"]))
        if post is None:
            author = users_by_name[p_data["author"]]
            linked_recipe = recipes_by_title.get(p_data["recipe_title"])
            post = Post(
                author_id=author.id,
                caption=p_data["caption"],
                image_url=p_data["image_url"],
                media_type="image",
                recipe_id=linked_recipe.id if linked_recipe else None,
            )
            db.add(post)
            db.flush()
            created_posts += 1

            for liker_name in p_data["likes_from"]:
                db.add(PostLike(user_id=users_by_name[liker_name].id, post_id=post.id))

            commenter_name, comment_body = p_data["comment"]
            db.add(
                PostComment(
                    user_id=users_by_name[commenter_name].id,
                    post_id=post.id,
                    content=comment_body,
                )
            )

    db.commit()
    return {
        "created_users": created_users,
        "created_recipes": created_recipes,
        "created_posts": created_posts,
    }


def main() -> None:
    db = SessionLocal()
    try:
        summary = seed_demo_data(db)
        print(f"Seed complete: {summary}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
