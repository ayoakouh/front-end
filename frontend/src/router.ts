import React from 'react';
import FeedPage from './pages/FeedPage';
import PostDetailPage from './pages/PostDetailPage';
import CreatePostPage from './pages/CreatePostPage';
import ExplorePage from './pages/ExplorePage';
import InterviewPage from './pages/InterviewPage';
import PendingPage from './pages/PendingPage';
import SuccessPage from './pages/SuccessPage';
import NotFoundPage from './pages/NotFoundPage';
// ── CHANGED: abrami auth + profile pages (ported onto the hash router)
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ResetPassPage from './pages/ResetPassPage';
import SettingsPage from './pages/SettingsPage';


const routeMap: Record<string, React.ComponentType> = {
    '': FeedPage,
    post: PostDetailPage,
    create: CreatePostPage,
    explore: ExplorePage,
    interview: InterviewPage,
    'interview/pending' : PendingPage,
    'interview/success' : SuccessPage,
    // ── CHANGED: new routes
    login: LoginPage,
    register: RegisterPage,
    reset_pass: ResetPassPage,
    settings: SettingsPage,
};


// ── CHANGED: extracted so App.tsx can also subscribe to the current route.
function readKey(): string {
    const hash = window.location.hash.replace(/^#/, '') || '/';
    return hash.replace(/^\//, '');
}

export function useHashRoute(): string {
    const [key, setKey] = React.useState(readKey);
    React.useEffect(() => {
        const handleHashChange = () => setKey(readKey());
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, []);
    return key;
}


export default function Router() {
    const path = useHashRoute();

    const segments = path.split('/').filter(Boolean);

    if (segments[0] === 'post' && segments.length === 2) {
        const postId = Number(segments[1]);
        if (Number.isInteger(postId) && postId > 0) {
            return React.createElement(PostDetailPage, { postId });
        }
    }

    const Component = routeMap[path] || NotFoundPage;

    return React.createElement(Component);
}


export function navigate(to: string) {
    window.location.hash = `#${to}`;
}

export const AUTH_ROUTES = ['login', 'register', 'reset_pass'];
