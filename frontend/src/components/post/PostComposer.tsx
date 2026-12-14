import { useMemo, useRef, useState } from "react";
import type { AuthUser } from "../../api/api";
import type { PostBlock } from "../../types/posts";
import {
  POST_CONTENT_MAX_LENGTH,
  POST_CONTENT_MIN_LENGTH,
  serializePostContent,
} from "../../utils/postContent";
import CreatePostTopBar from "./PostTop";
import CreatePostAuthorStrip from "./CreatePostAuth";
import CreatePostToolbar from "./PostTool";
import CreatePostEditor from "./PostEdit";
import { renderInlineMarkdown } from "./renderInlineMarkdown";
import { useI18n } from "../../i18n";

type BlockType = PostBlock["type"];

interface PostComposerProps {
  user: AuthUser | null;
  topic: string;
  initialTitle?: string;
  initialBlocks?: PostBlock[];
  backLabel?: string;
  onBack?: () => void;
  submitLabel?: string;
  submittingLabel?: string;
  requireChange?: boolean;
  onSubmit: (content: string) => Promise<void>;
}

const DEFAULT_BLOCKS: PostBlock[] = [{ type: "paragraph", text: "" }];

export default function PostComposer({
  user,
  topic,
  initialTitle = "",
  initialBlocks = DEFAULT_BLOCKS,
  backLabel = "Back to feed",
  onBack,
  submitLabel = "Publish",
  submittingLabel = "Publishing...",
  requireChange = false,
  onSubmit,
}: PostComposerProps) {
  const { t } = useI18n();
  const [title, setTitle] = useState(initialTitle);
  const [blocks, setBlocks] = useState<PostBlock[]>(
    initialBlocks.length > 0 ? initialBlocks : DEFAULT_BLOCKS,
  );
  const [activeBlockIndex, setActiveBlockIndex] = useState(0);
  const blockRefs = useRef<(HTMLTextAreaElement | HTMLInputElement | null)[]>([]);

  const [preview, setPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initialSerialized = useMemo(
    () => serializePostContent(initialTitle, initialBlocks),
    [initialTitle, initialBlocks],
  );
  const currentSerialized = useMemo(
    () => serializePostContent(title, blocks),
    [title, blocks],
  );
  const isDirty = currentSerialized !== initialSerialized;
  const charCount = currentSerialized.length;
  const isTooLong = charCount > POST_CONTENT_MAX_LENGTH;

  const readMinutes = useMemo(() => {
    const words = currentSerialized.split(/\s+/).filter(Boolean).length;
    return words === 0 ? 0 : Math.max(1, Math.round(words / 200));
  }, [currentSerialized]);

  const addBlock = (type: BlockType, afterIndex: number) => {
    const newBlocks = [...blocks];
    const insertIndex = Math.min(Math.max(afterIndex + 1, 0), newBlocks.length);
    newBlocks.splice(insertIndex, 0, { type, text: "" });
    setBlocks(newBlocks);
    setActiveBlockIndex(insertIndex);
    requestAnimationFrame(() => {
      blockRefs.current[insertIndex]?.focus();
    });
  };

  const updateBlock = (index: number, text: string) => {
    const newBlocks = [...blocks];
    newBlocks[index] = { ...newBlocks[index], text };
    setBlocks(newBlocks);
  };

  const removeBlock = (index: number) => {
    if (blocks.length <= 1) return;
    const newBlocks = blocks.filter((_, i) => i !== index);
    setBlocks(newBlocks);
    setActiveBlockIndex((prev) => Math.min(prev, newBlocks.length - 1));
  };

  const handleFormatInline = (syntax: "bold" | "italic" | "code" | "link") => {
    const idx = Math.min(Math.max(activeBlockIndex, 0), blocks.length - 1);
    const el = blockRefs.current[idx];
    const text = blocks[idx]?.text ?? "";
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    const selected = text.slice(start, end);

    let replacement: string;
    let selStart = start;
    let selEnd = start;
    if (syntax === "bold") {
      const inner = selected || t("bold text");
      replacement = `**${inner}**`;
      selStart = selected ? start + replacement.length : start + 2;
      selEnd = selected ? start + replacement.length : start + 2 + inner.length;
    } else if (syntax === "italic") {
      const inner = selected || t("italic text");
      replacement = `*${inner}*`;
      selStart = selected ? start + replacement.length : start + 1;
      selEnd = selected ? start + replacement.length : start + 1 + inner.length;
    } else if (syntax === "code") {
      const inner = selected || t("code");
      replacement = `\`${inner}\``;
      selStart = selected ? start + replacement.length : start + 1;
      selEnd = selected ? start + replacement.length : start + 1 + inner.length;
    } else {
      const inner = selected || t("link text");
      const url = "https://example.com";
      replacement = `[${inner}](${url})`;
      selStart = start + 2 + inner.length + 1;
      selEnd = selStart + url.length;
    }

    const nextText = text.slice(0, start) + replacement + text.slice(end);
    updateBlock(idx, nextText);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(selStart, selEnd);
    });
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      setError(t("Title is required."));
      return;
    }

    const content = currentSerialized;

    if (content.length < POST_CONTENT_MIN_LENGTH) {
      setError(t("Write at least {n} characters.", { n: POST_CONTENT_MIN_LENGTH }));
      return;
    }

    if (content.length > POST_CONTENT_MAX_LENGTH) {
      setError(t("Post must be {n} characters or fewer.", { n: POST_CONTENT_MAX_LENGTH }));
      return;
    }

    if (requireChange && !isDirty) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await onSubmit(content);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Failed to save post"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    if (isDirty && !window.confirm(t("Discard unsaved changes?"))) {
      return;
    }
    onBack?.();
  };

  return (
    <section className="w-full max-w-3xl mx-auto py-8 sm:py-10 px-2 sm:px-4">
      <CreatePostTopBar
        topic={topic}
        submitting={submitting}
        preview={preview}
        onTogglePreview={() => setPreview((prev) => !prev)}
        onPublish={() => {
          void handleSubmit();
        }}
        backLabel={backLabel}
        onBack={onBack ? handleBack : undefined}
        submitLabel={submitLabel}
        submittingLabel={submittingLabel}
        submitDisabled={isTooLong || (requireChange && !isDirty)}
      />

      {error && (
        <p
          role="alert"
          className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-400"
        >
          {error}
        </p>
      )}

      <CreatePostAuthorStrip user={user} topic={topic} />

        {!preview ? (
          <>
            <CreatePostEditor
              title={title}
              onTitleChange={setTitle}
              blocks={blocks}
              onUpdateBlock={updateBlock}
              onRemoveBlock={removeBlock}
              onFocusBlock={setActiveBlockIndex}
              blockRefs={blockRefs}
              toolbar={
                <CreatePostToolbar
                  onAddBlock={(type) => addBlock(type, activeBlockIndex)}
                  onFormatInline={handleFormatInline}
                />
              }
            />
            <div className="mt-6 pt-4 border-t border-border-subtle flex items-center justify-between text-xs text-[#6E7488]">
              <span>{readMinutes > 0 ? `${readMinutes} ${t("min read")}` : t("Draft")}</span>
              <span
                className={`tabular-nums ${
                  isTooLong ? "text-[#EF4444] font-medium" : ""
                }`}
              >
                {charCount} / {POST_CONTENT_MAX_LENGTH}
              </span>
            </div>
          </>
        ) : (
          <div className="space-y-6">
            <article className="prose dark:prose-invert max-w-none">
              <h1 className="font-[Newsreader,Georgia,serif] text-3xl sm:text-4xl font-normal leading-tight tracking-tight text-text-primary mb-6">
                {title || t("Untitled post")}
              </h1>
              <div className="space-y-6 text-text-light text-[17px] leading-[1.8] font-normal">
                {blocks.map((block, index) => (
                  <div key={index}>
                    {block.type === "paragraph" && (
                      <p className="whitespace-pre-line text-[17px] text-text-primary leading-[1.8] font-normal">
                        {renderInlineMarkdown(block.text)}
                      </p>
                    )}
                    {block.type === "heading" && (
                      <h2 className="font-[Newsreader,Georgia,serif] pt-4 text-[25px] font-normal tracking-tight text-text-primary">
                        {renderInlineMarkdown(block.text)}
                      </h2>
                    )}
                    {block.type === "quote" && (
                      <blockquote className="mt-4 border-l-2 border-[#5d55fa] pl-5 italic font-normal text-text-light leading-[1.8] whitespace-pre-line">
                        {renderInlineMarkdown(block.text)}
                      </blockquote>
                    )}
                  </div>
                ))}
              </div>
            </article>
          </div>
        )}
    </section>
  );
}
