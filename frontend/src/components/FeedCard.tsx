import { useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, Utensils } from "lucide-react";
import { FollowButton } from "./FollowButton";
import { LikeButton } from "./LikeButton";
import { BookmarkButton } from "./BookmarkButton";
import { CommentDrawer } from "./CommentDrawer";
import type { FeedPost } from "../services/api";

export interface FeedCardProps {
  post: FeedPost;
  currentUserId?: number;
  onFollowToggle?: (authorId: number, following: boolean, count?: number) => void;
}

/** Social feed post card featuring author info, follow action, recipe link, like/comment/bookmark controls. */
export function FeedCard({ post, currentUserId, onFollowToggle }: FeedCardProps) {
  const [showComments, setShowComments] = useState(false);
  const formattedDate = new Date(post.created_at).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });

  return (
    <article className="card feed-card mb-6 !p-0 !gap-0 overflow-hidden border border-stone-200/90 rounded-2xl bg-white shadow-sm hover:shadow-md transition-shadow">
      {/* Header: Author & Follow Action */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-stone-100">
        <Link
          to={`/users/${encodeURIComponent(post.author.username)}`}
          className="flex items-center gap-3 group"
        >
          {post.author.avatar_url ? (
            <img
              src={post.author.avatar_url}
              alt=""
              className="w-10 h-10 rounded-full object-cover border border-stone-200 group-hover:border-orange-500 transition-colors"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-800 font-bold flex items-center justify-center text-sm border border-orange-200 select-none group-hover:bg-orange-200 transition-colors">
              {post.author.username.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <span className="font-semibold text-sm text-stone-900 group-hover:text-orange-700 transition-colors block">
              {post.author.username}
            </span>
            <time className="text-xs text-stone-500 block">
              {formattedDate}
            </time>
          </div>
        </Link>

        <FollowButton
          targetUserId={post.author.id}
          targetUsername={post.author.username}
          currentUserId={currentUserId}
          size="sm"
          onToggle={onFollowToggle}
        />
      </div>

      {/* Uncropped Dish Photo on Warm Cream Canvas */}
      {post.image_url && (
        <div className="bg-[#f5efe6] flex items-center justify-center overflow-hidden">
          <img
            src={post.image_url}
            alt={post.caption || "Food post"}
            className="w-full max-h-[500px] object-contain mx-auto"
            loading="lazy"
          />
        </div>
      )}

      {/* Instagram-style Social Actions Bar directly below photo */}
      <div className="px-4 py-2.5 bg-stone-50/70 border-y border-stone-100 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <LikeButton postId={post.id} />
          <button
            type="button"
            onClick={() => setShowComments(true)}
            aria-label="Open comments"
            className="inline-flex items-center gap-1.5 text-sm text-stone-600 hover:text-orange-700 transition-colors font-medium"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Comments</span>
          </button>
        </div>
        <BookmarkButton postId={post.id} />
      </div>

      {/* Caption */}
      {post.caption && (
        <div className="px-4 py-3 text-sm text-stone-800 leading-relaxed whitespace-pre-wrap">
          {post.caption}
        </div>
      )}

      {/* Linked Recipe Card Banner */}
      {post.recipe && (
        <div className="px-4 pb-4">
          <Link
            to={`/recipes/${post.recipe.id}`}
            className="flex items-center justify-between p-3 rounded-xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200/80 transition-colors group text-stone-900"
          >
            <div className="flex items-center gap-2.5">
              <Utensils className="w-4 h-4 text-amber-700 flex-shrink-0" />
              <span className="font-semibold text-sm group-hover:text-amber-900">
                {post.recipe.title}
              </span>
            </div>
            <span className="text-xs text-amber-800 font-medium whitespace-nowrap">
              {post.recipe.cook_time_mins} min cook · {post.recipe.difficulty}
            </span>
          </Link>
        </div>
      )}

      {/* Slide-out comment thread drawer for this community post */}
      <CommentDrawer
        postId={post.id}
        isOpen={showComments}
        onClose={() => setShowComments(false)}
      />
    </article>
  );
}
