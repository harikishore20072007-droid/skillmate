import { useState, type FormEvent } from 'react';
import {
  ExternalLink,
  Flag,
  Heart,
  Loader2,
  MessageSquare,
  Send,
  Trash2,
} from 'lucide-react';
import {
  addPostComment,
  deletePost,
  loadPostComments,
  togglePostLike,
} from '../services/skillmateService';
import type { Post, PostComment, StudentProfile } from '../types';
import { formatPostTypeLabel, formatRelativeTime } from '../utils/validation';
import { Avatar } from './Avatar';
import { ReportModal } from './ReportModal';

interface PostCardProps {
  post: Post;
  currentUser: StudentProfile;
  isLiked: boolean;
  onLikeToggled: (postId: string, nowLiked: boolean) => void;
  onSelectAuthor: (authorId: string) => void;
}

export function PostCard({
  post,
  currentUser,
  isLiked,
  onLikeToggled,
  onSelectAuthor,
}: PostCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [actionError, setActionError] = useState('');

  const isOwner = post.authorId === currentUser.uid;

  async function handleLike() {
    if (likeBusy) return;
    setActionError('');
    setLikeBusy(true);
    try {
      await togglePostLike(post.id, currentUser.uid, isLiked);
      onLikeToggled(post.id, !isLiked);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update like.');
    } finally {
      setLikeBusy(false);
    }
  }

  async function handleToggleComments() {
    const next = !commentsOpen;
    setCommentsOpen(next);
    if (next && comments.length === 0 && post.commentsCount > 0) {
      setCommentsLoading(true);
      try {
        const list = await loadPostComments(post.id);
        setComments(list);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Unable to load comments.');
      } finally {
        setCommentsLoading(false);
      }
    }
  }

  async function handleAddComment(e: FormEvent) {
    e.preventDefault();
    if (!commentText.trim() || commentBusy) return;
    setActionError('');
    setCommentBusy(true);
    try {
      const created = await addPostComment(post.id, currentUser, commentText);
      setComments((prev) => [...prev, created]);
      setCommentText('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not post comment.');
    } finally {
      setCommentBusy(false);
    }
  }

  async function handleDelete() {
    if (deleteBusy || !isOwner) return;
    setDeleteBusy(true);
    try {
      await deletePost(post.id, currentUser.uid);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete post.');
      setDeleteBusy(false);
    }
  }

  return (
    <article className="rounded-2xl border border-slate-200 bg-white transition-colors dark:border-slate-800 dark:bg-slate-900">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 p-5 pb-3">
        <button
          type="button"
          onClick={() => onSelectAuthor(post.authorId)}
          className="flex min-w-0 items-center gap-3 text-left group"
        >
          <Avatar name={post.authorName} src={post.authorAvatarUrl} size="md" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0">
              <span className="truncate font-display text-sm font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400">
                {post.authorName}
              </span>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                @{post.authorUsername}
              </span>
            </div>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {post.authorCollege} · {formatRelativeTime(post.createdAt)}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
            {formatPostTypeLabel(post.postType)}
          </span>
          {isOwner ? (
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleteBusy}
              aria-label={`Delete post ${post.title}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
            >
              {deleteBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              aria-label={`Report post ${post.title}`}
              title="Report post"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
            >
              <Flag className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="px-5 pb-3">
        <h3 className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {post.title}
        </h3>
        <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {post.content}
        </p>

        {post.skills.length > 0 && (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            {post.skills.join(' · ')}
          </p>
        )}

        {(post.repoUrl || post.demoUrl) && (
          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-semibold">
            {post.repoUrl && (
              <a
                href={post.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-blue-600 hover:underline dark:text-blue-400"
              >
                Source repository
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {post.demoUrl && (
              <a
                href={post.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-violet-600 hover:underline dark:text-violet-400"
              >
                Live demo
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}
      </div>

      {/* Optional Media */}
      {post.mediaUrl && !imageFailed && (
        <div className="px-5 pb-3">
          <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100 dark:border-slate-800 dark:bg-slate-800/40">
            <img
              src={post.mediaUrl}
              alt={post.title}
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>
      )}

      {actionError && (
        <p className="px-5 pb-2 text-xs text-red-600 dark:text-red-400">{actionError}</p>
      )}

      {/* Action Bar */}
      <div className="flex items-center gap-5 border-t border-slate-100 px-5 py-3 dark:border-slate-800/80">
        <button
          type="button"
          onClick={handleLike}
          disabled={likeBusy}
          aria-pressed={isLiked}
          className={`inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium transition-colors ${
            isLiked
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
          <span className="tabular-nums">{post.likesCount}</span>
        </button>

        <button
          type="button"
          onClick={handleToggleComments}
          aria-expanded={commentsOpen}
          className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <MessageSquare className="h-4 w-4" />
          <span className="tabular-nums">{post.commentsCount}</span>
        </button>
      </div>

      {/* Expandable Comments */}
      {commentsOpen && (
        <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4 dark:border-slate-800 dark:bg-slate-950/50 rounded-b-2xl">
          {commentsLoading ? (
            <div className="flex items-center gap-2 py-2 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Loading comments...
            </div>
          ) : comments.length === 0 ? (
            <p className="py-1 text-xs text-slate-500 dark:text-slate-400">
              No comments yet. Start the discussion.
            </p>
          ) : (
            <div className="mb-3 space-y-3">
              {comments.map((c) => (
                <div key={c.id} className="flex gap-2.5">
                  <Avatar name={c.authorName} src={c.authorAvatarUrl} size="xs" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-1.5">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {c.authorName}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {formatRelativeTime(c.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {c.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAddComment} className="mt-2 flex items-center gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a constructive comment..."
              maxLength={600}
              aria-label={`Add a comment to ${post.title}`}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={!commentText.trim() || commentBusy}
              aria-label="Send comment"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              {commentBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
            </button>
          </form>
        </div>
      )}
      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        reporter={currentUser}
        targetType="post"
        targetId={post.id}
        targetTitle={post.title}
        targetAuthorId={post.authorId}
      />
    </article>
  );
}
