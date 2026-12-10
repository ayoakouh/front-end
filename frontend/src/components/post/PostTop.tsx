import { useNavigate } from "react-router-dom";

interface CreatePostTopBarProps {
  topic: string;
  submitting: boolean;
  preview: boolean;
  onTogglePreview: () => void;
  onPublish: () => void;
  backLabel?: string;
  onBack?: () => void;
  submitLabel?: string;
  submittingLabel?: string;
  submitDisabled?: boolean;
}

export default function CreatePostTopBar({
  topic,
  submitting,
  preview,
  onTogglePreview,
  onPublish,
  backLabel = "Back to feed",
  onBack,
  submitLabel = "Publish",
  submittingLabel = "Publishing...",
  submitDisabled = false,
}: CreatePostTopBarProps) {
  const navigate = useNavigate();
  const handleBack = onBack ?? (() => navigate("/feed"));

  return (
    <div className="flex items-center justify-between pb-8 mb-8 border-b border-[#1f212a]">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={handleBack}
          className="text-xs text-[#9ca3af] hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path d="M10 19l-7-7m0 0l7-7m-7 7h18" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
          </svg>
          {backLabel}
        </button>
      </div>

      <div className="flex items-center gap-3">
        <span className="bg-[#161720] border border-[#272938] text-xs text-gray-300 py-1.5 px-3 rounded-[5px]">
          {topic}
        </span>

        <button
          type="button"
          onClick={onTogglePreview}
          className="px-3 py-1.5 text-xs font-medium text-gray-400 hover:text-white transition-colors cursor-pointer"
        >
          {preview ? "Back to editor" : "Preview"}
        </button>

        <button
          type="button"
          disabled={submitting || submitDisabled}
          onClick={onPublish}
          className="bg-[#5d55fa] hover:bg-[#5249f0] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-medium px-4 py-1.5 rounded-[5px] transition-colors shadow-sm cursor-pointer"
        >
          {submitting ? submittingLabel : submitLabel}
        </button>
      </div>
    </div>
  );
}