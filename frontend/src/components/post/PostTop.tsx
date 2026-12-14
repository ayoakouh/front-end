import { useNavigate } from "react-router-dom";
import { useI18n } from "../../i18n";

interface CreatePostTopBarProps {
  topic?: string;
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
  const { t } = useI18n();
  const navigate = useNavigate();
  const handleBack = onBack ?? (() => navigate("/feed"));

  return (
    <div className="flex items-center justify-between gap-4 pb-4 mb-7 border-b border-border-subtle">
      <button
        type="button"
        onClick={handleBack}
        className="text-xs font-medium text-text-secondary hover:text-text-primary inline-flex items-center gap-1.5 py-1.5 transition-colors cursor-pointer"
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path d="M10 19l-7-7m0 0l7-7m-7 7h18" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        </svg>
        {t(backLabel)}
      </button>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onTogglePreview}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
            preview
              ? "bg-bg-elevated text-text-primary border border-border-subtle"
              : "text-text-secondary hover:text-text-primary hover:bg-bg-surface"
          }`}
        >
          {preview ? t("Back to editor") : t("Preview")}
        </button>

        <button
          type="button"
          disabled={submitting || submitDisabled}
          onClick={onPublish}
          className="bg-brand hover:bg-brand-hover disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-medium px-4 py-1.5 rounded-md transition-colors shadow-sm cursor-pointer"
        >
          {submitting ? t(submittingLabel) : t(submitLabel)}
        </button>
      </div>
    </div>
  );
}