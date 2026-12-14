import { useSearchParams, Link } from "react-router-dom";
import { useI18n } from "../i18n";

type OAuthErrorInfo = {
  title: string;
  text: string;
  action: { label: string; to: string };
};

const ERRORS: Record<string, OAuthErrorInfo> = {
  oauth_cancelled: {
    title: "Sign-in cancelled",
    text: "You cancelled the Google sign-in. No changes were made.",
    action: { label: "Try again", to: "/login" },
  },
  csrf: {
    title: "Security check failed",
    text: "Your sign-in session expired or was interrupted. Please start again.",
    action: { label: "Back to login", to: "/login" },
  },
  email_not_verified: {
    title: "Email not verified",
    text: "Your Google email isn't verified. Verify it with Google, then try again.",
    action: { label: "Back to login", to: "/login" },
  },
  email_in_use: {
    title: "Email already registered",
    text: "An account with this email already exists. Log in with your email and password instead.",
    action: { label: "Log in with password", to: "/login" },
  },
  oauth_failed: {
    title: "Google sign-in failed",
    text: "We couldn't complete the sign-in with Google. Please try again in a moment.",
    action: { label: "Try again", to: "/login" },
  },
  created_failed: {
    title: "Account creation failed",
    text: "We couldn't create your account. Please try again or register with email.",
    action: { label: "Register", to: "/register" },
  },
};

const FALLBACK: OAuthErrorInfo = {
  title: "Something went wrong",
  text: "An unknown error happened during sign-in.",
  action: { label: "Back to login", to: "/login" },
};

export default function OAuthError() {
  const [params] = useSearchParams();
  const reason = params.get("reason");
  const { t } = useI18n();

  const err =
    reason !== null && Object.hasOwn(ERRORS, reason) ? ERRORS[reason] : FALLBACK;

  return (
    <div className="min-h-screen bg-bg-base flex items-center justify-center p-4 font-sans antialiased">
      <div className="w-full max-w-md bg-bg-surface border border-border-subtle rounded-2xl p-8 text-center shadow-2xl">
        
        {/* Warning Icon */}
        <div className="mx-auto w-16 h-16 bg-[#ea5a65]/10 rounded-full flex items-center justify-center mb-6">
          <svg className="w-8 h-8 text-[#ea5a65]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>

        <h1 className="text-2xl font-serif text-text-primary tracking-tight mb-2">
          {t(err.title)}
        </h1>
        
        <p className="text-sm text-text-secondary leading-relaxed mb-8">
          {t(err.text)}
        </p>

        <Link 
          to={err.action.to}
          className="inline-flex items-center justify-center w-full px-5 py-3 bg-brand hover:bg-brand-hover text-white text-sm font-medium rounded-lg transition-colors"
        >
          {t(err.action.label)}
        </Link>
      </div>
    </div>
  );
}