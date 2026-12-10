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

    let replacement = "";
    let selStart = start;
    let selEnd = start;
    if (syntax === "bold") {
      const inner = selected || "bold text";
      replacement = `**${inner}**`;
      selStart = selected ? start + replacement.length : start + 2;
      selEnd = selected ? start + replacement.length : start + 2 + inner.length;
    } else if (syntax === "italic") {
      const inner = selected || "italic text";
      replacement = `*${inner}*`;
      selStart = selected ? start + replacement.length : start + 1;
      selEnd = selected ? start + replacement.length : start + 1 + inner.length;
    } else if (syntax === "code") {
      const inner = selected || "code";
      replacement = `\`${inner}\``;
      selStart = selected ? start + replacement.length : start + 1;
      selEnd = selected ? start + replacement.length : start + 1 + inner.length;
    } else {
      const inner = selected || "link text";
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
      setError("Title is required.");
      return;
    }

    const content = currentSerialized;

    if (content.length < POST_CONTENT_MIN_LENGTH) {
      setError(`Write at least ${POST_CONTENT_MIN_LENGTH} characters.`);
      return;
    }

    if (content.length > POST_CONTENT_MAX_LENGTH) {
      setError(`Post must be ${POST_CONTENT_MAX_LENGTH} characters or fewer.`);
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
      setError(err instanceof Error ? err.message : "Failed to save post");
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    if (isDirty && !window.confirm("Discard unsaved changes?")) {
      return;
    }
    onBack?.();
  };

  return (
    <main className="flex-1 px-8 lg:px-12 py-8 max-w-6xl mx-auto">
      <div className="max-w-3xl mx-auto py-4 px-4">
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

        {error && <p className="mb-6 text-sm text-[#EF4444]">{error}</p>}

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
            <div className="mt-6 flex justify-end">
              <span
                className={`text-xs ${
                  isTooLong ? "text-[#EF4444]" : "text-[#63687b]"
                }`}
              >
                {charCount} / {POST_CONTENT_MAX_LENGTH}
              </span>
            </div>
          </>
        ) : (
          <div className="space-y-6">
            <article className="prose prose-invert max-w-none">
              <h1 className="font-[Newsreader,Georgia,serif] text-3xl font-normal tracking-tight text-[#F4F4F7] mb-4">
                {title}
              </h1>
              <div className="text-sm text-[#9E9EA7] mb-6">
                {topic} · {readMinutes} min read
              </div>
              <div className="space-y-6 text-[#C4C9D5] text-[17px] leading-[1.8] font-normal">
                {blocks.map((block, index) => (
                  <div key={index}>
                    {block.type === "paragraph" && (
                      <p className="whitespace-pre-line text-[18px] text-[#E2E5EA] leading-relaxed font-normal">
                        {renderInlineMarkdown(block.text)}
                      </p>
                    )}
                    {block.type === "heading" && (
                      <h2 className="font-[Newsreader,Georgia,serif] pt-4 text-[26px] font-normal tracking-tight text-white">
                        {renderInlineMarkdown(block.text)}
                      </h2>
                    )}
                    {block.type === "quote" && (
                      <blockquote className="mt-4 border-l-2 border-[#2A2B35] pl-6 italic font-normal text-[#9E9EA7] leading-relaxed whitespace-pre-line">
                        {renderInlineMarkdown(block.text)}
                      </blockquote>
                    )}
                  </div>
                ))}
              </div>
            </article>
          </div>
        )}
      </div>
    </main>
  );
}
