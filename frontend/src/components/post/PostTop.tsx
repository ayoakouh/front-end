import { useNavigate } from "react-router-dom";

interface CreatePostTopBarProps {
  topic: string;
  submitting: boolean;
  preview: boolean;
  onTogglePreview: () => void;
  onPublish: () => void;
}

export default function CreatePostTopBar({topic,submitting,preview,onTogglePreview,onPublish}: CreatePostTopBarProps) {
    const navigate = useNavigate();
  return (
    <div className="flex items-center justify-between pb-8 mb-8 border-b border-[#1f212a]">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate("/feed")}
          className="text-xs text-[#9ca3af] hover:text-white flex items-center gap-1.5 transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path d="M10 19l-7-7m0 0l7-7m-7 7h18" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
          </svg>
          Back to feed
        </button>
      </div>

      <div className="flex items-center gap-3">
        <span className="bg-[#161720] border border-[#272938] text-xs text-gray-300 py-1.5 px-3 rounded-[5px]">
          {topic}
        </span>

        <button
          type="button"
          onClick={onTogglePreview}
          className="px-3 py-1.5 text-xs font-medium text-gray-400 hover:text-white transition-colors"
        >
          {preview ? "Back to editor" : "Preview"}
        </button>

        <button
          type="button"
          disabled={submitting}
          onClick={onPublish}
          className="bg-[#5d55fa] hover:bg-[#5249f0] disabled:opacity-50 text-white text-xs font-medium px-4 py-1.5 rounded-[5px] transition-colors shadow-sm"
        >
          {submitting ? "Publishing..." : "Publish"}
        </button>
      </div>
    </div>
  );
}