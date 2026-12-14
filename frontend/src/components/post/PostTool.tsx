import { useI18n } from "../../i18n";

type BlockType = "paragraph" | "heading" | "quote";

interface CreatePostToolbarProps {
  onAddBlock: (type: BlockType) => void;
  onFormatInline?: (syntax: "bold" | "italic" | "code" | "link") => void;
}

export default function CreatePostToolbar({ onAddBlock, onFormatInline }: CreatePostToolbarProps) {
  const { t } = useI18n();
  const btnClass =
    "h-8 w-8 inline-flex items-center justify-center rounded-md text-text-secondary hover:text-text-primary hover:bg-bg-elevated transition-colors cursor-pointer";

  return (
    <div
      role="toolbar"
      aria-label={t("Formatting options")}
      className="sticky top-16 z-30 my-4 inline-flex flex-wrap items-center gap-1 rounded-lg border border-border-subtle bg-bg-surface/95 p-1 backdrop-blur"
    >
      <button
        type="button"
        aria-label={t("Bold")}
        title={t("Bold")}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onFormatInline?.("bold")}
        className={`${btnClass} font-bold text-[13px]`}
      >
        B
      </button>
      <button
        type="button"
        aria-label={t("Italic")}
        title={t("Italic")}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onFormatInline?.("italic")}
        className={`${btnClass} italic font-serif text-[14px]`}
      >
        I
      </button>
      <button
        type="button"
        aria-label={t("Insert link")}
        title={t("Insert link")}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onFormatInline?.("link")}
        className={btnClass}
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
          />
        </svg>
      </button>
      <button
        type="button"
        aria-label={t("Code")}
        title={t("Inline code")}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onFormatInline?.("code")}
        className={btnClass}
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        </svg>
      </button>

      <span aria-hidden="true" className="mx-1 h-4 w-px bg-bg-elevated" />

      <button
        type="button"
        aria-label={t("Heading")}
        title={t("Add heading")}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onAddBlock("heading")}
        className={`${btnClass} font-serif text-[12.5px] font-semibold`}
      >
        H
      </button>
      <button
        type="button"
        aria-label={t("Blockquote")}
        title={t("Add quote")}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onAddBlock("quote")}
        className={`${btnClass} text-xs font-serif italic`}
      >
        “ ”
      </button>
      <button
        type="button"
        aria-label={t("Paragraph")}
        title={t("Add paragraph")}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onAddBlock("paragraph")}
        className={btnClass}
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        </svg>
      </button>
    </div>
  );
}