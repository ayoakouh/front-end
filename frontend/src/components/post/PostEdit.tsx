import type { MutableRefObject, ReactNode } from "react";
import type { PostBlock } from "../../types/posts";
import { useI18n } from "../../i18n";

export type { PostBlock };

function autoResize(el: HTMLTextAreaElement) {
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}

interface CreatePostEditorProps {
  title: string;
  onTitleChange: (value: string) => void;
  blocks: PostBlock[];
  onUpdateBlock: (index: number, text: string) => void;
  onRemoveBlock: (index: number) => void;
  onFocusBlock?: (index: number) => void;
  toolbar?: ReactNode;
  blockRefs?: MutableRefObject<(HTMLTextAreaElement | HTMLInputElement | null)[]>;
}

export default function CreatePostEditor({
  title,
  onTitleChange,
  blocks,
  onUpdateBlock,
  onRemoveBlock,
  onFocusBlock,
  toolbar,
  blockRefs,
}: CreatePostEditorProps) {
  const { t } = useI18n();
  const handleBodyTab = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
    index: number,
    text: string
  ) => {
    if (e.key !== "Tab") return;
    e.preventDefault();
    const el = e.currentTarget;
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    const nextText = text.slice(0, start) + "  " + text.slice(end);
    onUpdateBlock(index, nextText);
    requestAnimationFrame(() => {
      el.selectionStart = el.selectionEnd = start + 2;
    });
  };

  return (
    <div>
      {/* Title Canvas */}
      <div className="mb-2">
        <textarea
          id="post-title"
          ref={(el) => {
            if (el) autoResize(el);
          }}
          rows={1}
          value={title}
          maxLength={120}
          onChange={(e) => {
            autoResize(e.currentTarget);
            onTitleChange(e.target.value);
          }}
          onKeyDown={(e) => {
            if ((e.key === "Tab" && !e.shiftKey) || e.key === "Enter") {
              e.preventDefault();
              blockRefs?.current[0]?.focus();
            }
          }}
          placeholder={t("Give your idea a title...")}
          className="w-full bg-transparent border-0 px-0 py-0 text-3xl sm:text-[38px] font-[Newsreader,Georgia,serif] font-normal tracking-tight text-text-primary placeholder-[#505466] focus:ring-0 focus:outline-none resize-none leading-[1.2]"
        />
      </div>

      {/* Inline Toolbar */}
      {toolbar}

      {/* Body Canvas */}
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            blockRefs?.current[blocks.length - 1]?.focus();
          }
        }}
        className="mt-4 min-h-[280px] space-y-5 cursor-text"
      >
        {blocks.map((block, index) => (
          <div key={index} className="group relative flex items-start gap-2">
            <div className="flex-1 min-w-0">
              {block.type === "paragraph" && (
                <textarea
                  ref={(el) => {
                    if (blockRefs) blockRefs.current[index] = el;
                    if (el) autoResize(el);
                  }}
                  value={block.text}
                  onFocus={() => onFocusBlock?.(index)}
                  onChange={(e) => {
                    autoResize(e.currentTarget);
                    onUpdateBlock(index, e.target.value);
                  }}
                  onKeyDown={(e) => handleBodyTab(e, index, block.text)}
                  placeholder={
                    index === 0
                      ? t("Share an insight, challenge an assumption, or explain something only experience could teach you...")
                      : t("Continue writing...")
                  }
                  rows={index === 0 && blocks.length === 1 ? 8 : 1}
                  className="w-full overflow-hidden bg-transparent border-0 px-0 pt-1 text-[17px] leading-[1.8] text-text-primary placeholder-text-muted focus:ring-0 focus:outline-none resize-none font-normal"
                />
              )}

              {block.type === "heading" && (
                <input
                  ref={(el) => {
                    if (blockRefs) blockRefs.current[index] = el;
                  }}
                  type="text"
                  value={block.text}
                  onFocus={() => onFocusBlock?.(index)}
                  onChange={(e) => onUpdateBlock(index, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Tab" && !e.shiftKey) {
                      e.preventDefault();
                      blockRefs?.current[index + 1]?.focus();
                    }
                  }}
                  placeholder={t("Section heading...")}
                  className="w-full bg-transparent border-0 px-0 py-1 text-[25px] font-[Newsreader,Georgia,serif] text-text-primary placeholder-[#505466] focus:ring-0 focus:outline-none"
                />
              )}

              {block.type === "quote" && (
                <textarea
                  ref={(el) => {
                    if (blockRefs) blockRefs.current[index] = el;
                    if (el) autoResize(el);
                  }}
                  value={block.text}
                  onFocus={() => onFocusBlock?.(index)}
                  onChange={(e) => {
                    autoResize(e.currentTarget);
                    onUpdateBlock(index, e.target.value);
                  }}
                  onKeyDown={(e) => handleBodyTab(e, index, block.text)}
                  placeholder={t("Quote text...")}
                  rows={1}
                  className="w-full overflow-hidden bg-transparent border-0 border-l-2 border-[#5d55fa] pl-5 py-1 text-[17px] italic leading-[1.8] text-text-light placeholder-[#585c6d] focus:ring-0 focus:outline-none resize-none"
                />
              )}
            </div>

            {blocks.length > 1 && (
              <button
                type="button"
                tabIndex={-1}
                onClick={() => onRemoveBlock(index)}
                aria-label={t("Remove block")}
                className="opacity-0 group-hover:opacity-100 text-xs text-[#717688] hover:text-[#EF4444] transition-opacity pt-2 px-1"
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}