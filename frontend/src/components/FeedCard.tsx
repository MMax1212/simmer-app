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
          <div className="avatar-story-ring">
            {post.author.avatar_url ? (
              <img
                src={post.author.avatar_url}
                alt=""
                className="w-10 h-10 rounded-full object-cover border-2 border-white"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-orange-50 text-orange-700 font-bold flex items-center justify-center text-sm border-2 border-white select-none">
                {post.author.username.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div>
            <span className="font-semibold text-sm text-stone-900 group-hover:text-orange-600 transition-colors block">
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
        <div className="bg-[#fcf6ef] flex items-center justify-center overflow-hidden">
          <img
            src={post.image_url}
            alt={post.caption || "Food post"}
            className="w-full max-h-[500px] object-contain mx-auto"
            loading="lazy"
          />
        </div>
      )}

      {/* Instagram-style Social Actions Bar directly below photo */}
      <div className="px-4 py-2.5 bg-[#fffcf8] border-y border-orange-100/80 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <LikeButton postId={post.id} />
          <button
            type="button"
            onClick={() => setShowComments(true)}
            aria-label="Open comments"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-100 hover:bg-orange-50 text-stone-700 hover:text-orange-700 transition-colors text-sm font-medium"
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
            className="flex items-center justify-between gap-3 p-3 rounded-xl bg-gradient-to-r from-orange-50 via-amber-50 to-rose-50/70 hover:from-orange-100/80 hover:to-amber-100/80 border border-orange-200/80 transition-colors group text-stone-900"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="p-1.5 rounded-lg bg-white text-orange-600 shadow-xs border border-orange-100 flex-shrink-0">
                <Utensils className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <span className="font-bold text-sm group-hover:text-orange-700 block truncate">
                  {post.recipe.title}
                </span>
                <span className="text-xs text-stone-600 font-medium whitespace-nowrap">
                  {post.recipe.cook_time_mins} min cook · {post.recipe.difficulty}
                </span>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-white text-orange-700 border border-orange-200 text-xs font-bold whitespace-nowrap shadow-xs group-hover:bg-orange-600 group-hover:text-white group-hover:border-orange-600 transition-colors">
              Cook this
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
