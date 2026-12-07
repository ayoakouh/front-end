type BlockType = "paragraph" | "heading" | "quote";

interface CreatePostToolbarProps {
  onAddBlock: (type: BlockType) => void;
  onFormatInline?: (syntax: "bold" | "italic" | "code" | "link") => void;
}

export default function CreatePostToolbar({ onAddBlock, onFormatInline }: CreatePostToolbarProps) {
  return (
    <div className="sticky top-16 z-30 bg-[#0c0d11]/90 backdrop-blur py-2 my-4 border-y border-[#1f212a] flex items-center gap-5 text-[#888e9f]">
      <button
        type="button"
        aria-label="Bold"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onFormatInline?.("bold")}
        className="font-bold text-[13px] hover:text-white transition-colors"
      >
        B
      </button>
      <button
        type="button"
        aria-label="Italic"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onFormatInline?.("italic")}
        className="italic font-serif text-[14px] hover:text-white transition-colors"
      >
        I
      </button>
      <button
        type="button"
        aria-label="Blockquote"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onAddBlock("quote")}
        className="hover:text-white transition-colors text-xs font-serif italic"
      >
        “ ”
      </button>
      <button
        type="button"
        aria-label="Paragraph"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onAddBlock("paragraph")}
        className="hover:text-white transition-colors"
        title="Add paragraph"
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        </svg>
      </button>
      <button
        type="button"
        aria-label="Insert Link"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onFormatInline?.("link")}
        className="hover:text-white transition-colors"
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
        aria-label="Code"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onFormatInline?.("code")}
        className="hover:text-white transition-colors"
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        </svg>
      </button>
    </div>
  );
}