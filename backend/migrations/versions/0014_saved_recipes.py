"""Create saved_recipes table for direct recipe bookmarks."""
from alembic import op
import sqlalchemy as sa

revision = "0014_saved_recipes"
down_revision = "0013_create_media_assets_table"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "saved_recipes",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("recipe_id", sa.Integer(), sa.ForeignKey("recipes.id", ondelete="CASCADE"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("user_id", "recipe_id", name="uq_saved_recipes_user_recipe"),
    )
    op.create_index("ix_saved_recipes_user_id", "saved_recipes", ["user_id"])
    op.create_index("ix_saved_recipes_recipe_id", "saved_recipes", ["recipe_id"])


def downgrade():
    op.drop_index("ix_saved_recipes_recipe_id", table_name="saved_recipes")
    op.drop_index("ix_saved_recipes_user_id", table_name="saved_recipes")
    op.drop_table("saved_recipes")
