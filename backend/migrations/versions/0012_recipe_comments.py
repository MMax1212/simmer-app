"""Create recipe_comments table."""
from alembic import op
import sqlalchemy as sa

revision = "0012_recipe_comments"
down_revision = "0011_grocery_lists_and_items"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "recipe_comments",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column(
            "user_id",
            sa.Integer(),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "recipe_id",
            sa.Integer(),
            sa.ForeignKey("recipes.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )
    op.create_index("ix_recipe_comments_user_id", "recipe_comments", ["user_id"])
    op.create_index("ix_recipe_comments_recipe_id", "recipe_comments", ["recipe_id"])
    op.create_index("ix_recipe_comments_created_at", "recipe_comments", ["created_at"])


def downgrade() -> None:
    op.drop_index("ix_recipe_comments_created_at", table_name="recipe_comments")
    op.drop_index("ix_recipe_comments_recipe_id", table_name="recipe_comments")
    op.drop_index("ix_recipe_comments_user_id", table_name="recipe_comments")
    op.drop_table("recipe_comments")
