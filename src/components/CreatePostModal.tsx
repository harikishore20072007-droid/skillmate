import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { AlertCircle, ImagePlus, Loader2, X } from 'lucide-react';
import { createPost, uploadImageAsset } from '../services/skillmateService';
import type { PostType, StudentProfile } from '../types';
import {
  hasFieldErrors,
  MAX_LENGTHS,
  parseSkills,
  validatePostInput,
  type FieldErrors,
} from '../utils/validation';

interface CreatePostModalProps {
  open: boolean;
  onClose: () => void;
  author: StudentProfile;
}

const POST_TYPES: Array<{ value: PostType; label: string }> = [
  { value: 'project', label: 'Project' },
  { value: 'innovation', label: 'Innovation' },
  { value: 'achievement', label: 'Achievement' },
  { value: 'update', label: 'Update' },
];

export function CreatePostModal({ open, onClose, author }: CreatePostModalProps) {
  const [postType, setPostType] = useState<PostType>('project');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<string>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  function resetAndClose() {
    setPostType('project');
    setTitle('');
    setContent('');
    setSkillsInput('');
    setRepoUrl('');
    setDemoUrl('');
    setMediaFile(null);
    setMediaPreview('');
    setError('');
    setFieldErrors({});
    onClose();
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a JPEG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5 MB.');
      return;
    }
    setError('');
    setMediaFile(file);
    setMediaPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    const errors = validatePostInput({
      title,
      content,
      postType,
      repoUrl,
      demoUrl,
    });
    setFieldErrors(errors);
    if (hasFieldErrors(errors)) return;

    setSubmitting(true);
    try {
      let mediaUrl = '';
      if (mediaFile) {
        try {
          mediaUrl = await uploadImageAsset('posts', author.uid, mediaFile);
        } catch (uploadErr) {
          throw new Error(
            uploadErr instanceof Error
              ? `Image upload failed: ${uploadErr.message}. Verify Firebase Storage rules or post without an image.`
              : 'Image upload failed.'
          );
        }
      }

      await createPost(author, {
        postType,
        title,
        content,
        skills: parseSkills(skillsInput, MAX_LENGTHS.postSkills),
        mediaUrl,
        repoUrl,
        demoUrl,
      });

      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish post.');
    } finally {
      setSubmitting(false);
    }
  }

  const inputBase =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-post-title"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-6 shadow-xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex items-center justify-between">
          <h2
            id="create-post-title"
            className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
          >
            Share your work
          </h2>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
            {POST_TYPES.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setPostType(item.value)}
                className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  postType === item.value
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="post-title" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Headline
            </label>
            <input
              id="post-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Autonomous Solar Rover Navigation Stack"
              maxLength={MAX_LENGTHS.postTitle}
              className={inputBase}
            />
            {fieldErrors.title && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.title}</p>}
          </div>

          <div>
            <label htmlFor="post-content" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Description
            </label>
            <textarea
              id="post-content"
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share what you built, what problem it solves, and the feedback or collaborators you are looking for."
              maxLength={MAX_LENGTHS.postContent}
              className={`${inputBase} resize-y`}
            />
            {fieldErrors.content && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.content}</p>}
          </div>

          <div>
            <label htmlFor="post-skills" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Skills used (comma-separated, up to 8)
            </label>
            <input
              id="post-skills"
              type="text"
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              placeholder="React, Python, CAD, Embedded Systems"
              className={inputBase}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="post-repo" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Repository URL (optional)
              </label>
              <input
                id="post-repo"
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/..."
                className={inputBase}
              />
              {fieldErrors.repoUrl && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.repoUrl}</p>}
            </div>
            <div>
              <label htmlFor="post-demo" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Demo or writeup URL (optional)
              </label>
              <input
                id="post-demo"
                type="url"
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
                placeholder="https://..."
                className={inputBase}
              />
              {fieldErrors.demoUrl && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.demoUrl}</p>}
            </div>
          </div>

          <div>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              className="hidden"
            />
            {mediaPreview ? (
              <div className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                <img
                  src={mediaPreview}
                  alt="Selected showcase preview"
                  className="max-h-56 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setMediaFile(null);
                    setMediaPreview('');
                    if (fileRef.current) fileRef.current.value = '';
                  }}
                  aria-label="Remove selected image"
                  className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-600 transition-colors hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-400 dark:hover:border-blue-500 dark:hover:text-blue-400"
              >
                <ImagePlus className="h-4 w-4" />
                Upload project photo (up to 5 MB)
              </button>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={resetAndClose}
              className="min-h-[40px] rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Publish post
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
