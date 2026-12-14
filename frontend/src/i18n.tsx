import { createContext, useContext } from 'react'

export type Lang = 'en' | 'ar' | 'fr'

export const LANGUAGES: { code: Lang; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'ar', label: 'العربية' },
]

// Translations are keyed by the English source text: a missing key falls back to
// English, so new strings never crash the UI.
const ar: Record<string, string> = {
  // Shell
  'Feed': 'الرئيسية',
  'Explore': 'استكشاف',
  'Friends': 'الأصدقاء',
  'Messages': 'الرسائل',
  'Notifications': 'الإشعارات',
  'Settings': 'الإعدادات',
  'Log out': 'تسجيل الخروج',
  'View Profile': 'عرض الملف الشخصي',
  'Write': 'اكتب',
  'The difference': 'الفرق',
  'How it works': 'كيف يعمل',
  'Our community': 'مجتمعنا',
  'Privacy Policy': 'سياسة الخصوصية',
  'Terms of Service': 'شروط الخدمة',
  'Legal': 'قانوني',
  'Last updated: {date}': 'آخر تحديث: {date}',
  'Knowledge deserves better.': 'المعرفة تستحق الأفضل.',

  // Home
  'A NETWORK BUILT ON SUBSTANCE': 'شبكة مبنية على الجوهر',
  'Share what you': 'شارك ما',
  'actually know.': 'تعرفه حقاً.',
  'A home for verified minds to share deep knowledge, find their peers, and turn expertise into meaningful conversation.':
    'بيت للعقول الموثّقة لمشاركة المعرفة العميقة، والعثور على أقرانهم، وتحويل الخبرة إلى حوار ذي معنى.',
  'Get Started': 'ابدأ الآن',
  'Log In': 'تسجيل الدخول',
  'Your knowledge. Verified. Not your follower count.': 'معرفتك. موثّقة. لا عدد متابعيك.',
  'Less noise. More knowledge.': 'ضجيج أقل. معرفة أكثر.',
  'Verified Expertise': 'خبرة موثّقة',
  'Your knowledge speaks first. An AI-powered interview verifies the experience behind every voice.':
    'معرفتك تتحدث أولاً. مقابلة مدعومة بالذكاء الاصطناعي توثّق الخبرة خلف كل صوت.',
  'Real Connections': 'تواصل حقيقي',
  'Find people who understand your field—and challenge you to see beyond it.':
    'اعثر على من يفهم مجالك — ويتحداك أن ترى ما وراءه.',
  'Deep Conversations': 'حوارات عميقة',
  'Go past the headline. Share ideas worth reading and have discussions worth staying for.':
    'تجاوز العنوان. شارك أفكاراً تستحق القراءة وحوارات تستحق البقاء.',
  'Your expertise belongs here.': 'خبرتك مكانها هنا.',
  'THREE STEPS. A HIGHER STANDARD.': 'ثلاث خطوات. معيار أعلى.',
  'Sign Up': 'إنشاء حساب',
  'Create your profile. Tell us what you know and where your curiosity takes you.':
    'أنشئ ملفك الشخصي. أخبرنا بما تعرفه وإلى أين يأخذك فضولك.',
  'Pass the AI Interview': 'اجتز مقابلة الذكاء الاصطناعي',
  'A thoughtful conversation, not a checklist. Show the depth of your expertise.':
    'حوار مدروس، لا قائمة تحقق. أظهر عمق خبرتك.',
  'Start Posting': 'ابدأ النشر',
  'Earn your verified badge and contribute to a community that values substance.':
    'اكسب شارة التوثيق وساهم في مجتمع يقدّر الجوهر.',
  'In good, thoughtful company.': 'في صحبة جيدة ومفكّرة.',
  'Finally, a place where the depth of your work matters more than the reach of your posts.':
    'أخيراً، مكان يكون فيه عمق عملك أهم من انتشار منشوراتك.',
  'The best conversations I’ve had online started with people who actually know their craft.':
    'أفضل الحوارات التي خضتها عبر الإنترنت بدأت مع أشخاص يعرفون حرفتهم حقاً.',
  'I came to share what I know. I stayed for everything I didn’t.':
    'جئت لأشارك ما أعرفه. وبقيت من أجل كل ما لا أعرفه.',
  'Machine Learning': 'تعلّم الآلة',
  'Systems Engineering': 'هندسة الأنظمة',
  'Behavioral Science': 'العلوم السلوكية',

  // Language toggle
  'Switch to Arabic': 'التبديل إلى العربية',
  'Switch to English': 'التبديل إلى الإنجليزية',

  // Auth
  'Checking session...': 'جارٍ التحقق من الجلسة...',
  'Welcome back.': 'أهلاً بعودتك.',
  'Enter your email and password to log in to your account.':
    'أدخل بريدك الإلكتروني وكلمة المرور لتسجيل الدخول إلى حسابك.',
  'Email address': 'البريد الإلكتروني',
  'Password': 'كلمة المرور',
  'Enter your password': 'أدخل كلمة المرور',
  'Logging in…': 'جارٍ تسجيل الدخول…',
  'New here?': 'جديد هنا؟',
  'Create an account': 'أنشئ حساباً',
  'Reset Password?': 'نسيت كلمة المرور؟',
  'Reset': 'إعادة التعيين',
  'Already have an account?': 'لديك حساب بالفعل؟',
  'Log in': 'تسجيل الدخول',
  'or': 'أو',
  'Sign in with Google': 'تسجيل الدخول عبر Google',
  'YOUR COMMUNITY IS WAITING': 'مجتمعك ينتظرك',
  'Good conversations': 'الحوارات الجيدة',
  "don't end here.": 'لا تنتهي هنا.',
  'Pick up where you left off. Fresh perspectives, familiar minds, and ideas worth your time.':
    'تابع من حيث توقفت. وجهات نظر جديدة، وعقول مألوفة، وأفكار تستحق وقتك.',
  'Create your account': 'أنشئ حسابك',
  'Your knowledge is the starting point.': 'معرفتك هي نقطة البداية.',
  'Username': 'اسم المستخدم',
  'Area of expertise': 'مجال الخبرة',
  'Engineering & Technology': 'الهندسة والتقنية',
  'Product & Design': 'المنتج والتصميم',
  'Data Science & AI': 'علوم البيانات والذكاء الاصطناعي',
  'Business & Strategy': 'الأعمال والاستراتيجية',
  'Verify Password': 'تأكيد كلمة المرور',
  'Create a strong password': 'أنشئ كلمة مرور قوية',
  'Confirm your password': 'أكّد كلمة المرور',
  'Creating Account...': 'جارٍ إنشاء الحساب...',
  'Create Account': 'إنشاء الحساب',
  'Start with your email. Your expertise interview comes next.':
    'ابدأ ببريدك الإلكتروني. تأتي مقابلة الخبرة بعد ذلك.',
  'By registering, you agree to our': 'بالتسجيل، فإنك توافق على',
  'and our': 'و',
  'Passwords do not match.': 'كلمتا المرور غير متطابقتين.',
  'Registration failed. Please try again.': 'فشل التسجيل. حاول مرة أخرى.',
  'Cannot reach the server. Is the backend running?': 'تعذّر الوصول إلى الخادم. هل الخادم يعمل؟',
  'Login failed. Please try again.': 'فشل تسجيل الدخول. حاول مرة أخرى.',
  'Cannot reach the server. Please try again in a moment.':
    'تعذّر الوصول إلى الخادم. حاول مجدداً بعد قليل.',
  '01 / YOUR NEXT CHAPTER': '01 / فصلك القادم',
  'Great minds': 'العقول العظيمة',
  'deserve good': 'تستحق صحبة',
  'company.': 'طيبة.',
  'Bring your experience. Find your peers. Join a network where what you know matters more than who you know.':
    'أحضر خبرتك. اعثر على أقرانك. انضم إلى شبكة يكون فيها ما تعرفه أهم من من تعرف.',
  'Show your expertise in an AI interview': 'أظهر خبرتك في مقابلة ذكاء اصطناعي',
  'Get verified. Start contributing.': 'احصل على التوثيق. ابدأ المساهمة.',

  // Password reset
  'Forgot Password': 'نسيت كلمة المرور',
  'Verify Your Email': 'تحقق من بريدك الإلكتروني',
  'Reset Password': 'إعادة تعيين كلمة المرور',
  'Enter your email address and we will send you a verification code.':
    'أدخل بريدك الإلكتروني وسنرسل لك رمز التحقق.',
  'Email Address': 'البريد الإلكتروني',
  'Enter your email': 'أدخل بريدك الإلكتروني',
  'Sending...': 'جارٍ الإرسال...',
  'Send Verification Code': 'إرسال رمز التحقق',
  'Verification Code': 'رمز التحقق',
  'Enter the code': 'أدخل الرمز',
  'Verifying...': 'جارٍ التحقق...',
  'Verify Code': 'تحقق من الرمز',
  'Resend Code': 'إعادة إرسال الرمز',
  'New Password': 'كلمة المرور الجديدة',
  'Confirm New Password': 'تأكيد كلمة المرور الجديدة',
  'Resetting...': 'جارٍ إعادة التعيين...',
  'Back to Login': 'العودة لتسجيل الدخول',
  'Could not send verification code.': 'تعذّر إرسال رمز التحقق.',
  'If an account exists for this email, a code was sent.':
    'إذا كان هناك حساب بهذا البريد، فقد أُرسل رمز إليه.',
  'Server unavailable. Try again later.': 'الخادم غير متاح. حاول لاحقاً.',
  'Invalid or expired verification code.': 'رمز التحقق غير صالح أو منتهي.',
  'Email verified. You can now reset your password.':
    'تم التحقق من البريد. يمكنك الآن إعادة تعيين كلمة المرور.',
  'Password reset failed. Try again.': 'فشلت إعادة تعيين كلمة المرور. حاول مجدداً.',
  'Could not resend code.': 'تعذّرت إعادة إرسال الرمز.',
  'If an account exists for this email, a new code will arrive shortly.':
    'إذا كان هناك حساب بهذا البريد، فسيصل رمز جديد قريباً.',
  'Create a new password for your account.': 'أنشئ كلمة مرور جديدة لحسابك.',
  'We sent a verification code to {email}. Enter it below.':
    'أرسلنا رمز تحقق إلى {email}. أدخله أدناه.',

  // Feed / explore / posts
  'Loading posts...': 'جارٍ تحميل المنشورات...',
  'No posts yet.': 'لا توجد منشورات بعد.',
  'Create the first one!': 'أنشئ أول منشور!',
  'No posts match "{q}".': 'لا توجد منشورات تطابق "{q}".',
  'Failed to load posts': 'تعذّر تحميل المنشورات',
  '{n} articles': '{n} مقالات',
  'min read': 'دقيقة قراءة',
  'Loading post...': 'جارٍ تحميل المنشور...',
  'Post not found.': 'المنشور غير موجود.',
  'Failed to load post': 'تعذّر تحميل المنشور',
  'Verified': 'موثّق',
  'Verified via AI': 'موثّق عبر الذكاء الاصطناعي',
  'Follow': 'متابعة',
  'Discussion': 'النقاش',
  '{n} comments': '{n} تعليقات',
  'Sort by:': 'ترتيب حسب:',
  'Most insightful': 'الأكثر إفادة',
  'Reply': 'رد',
  'Write a comment...': 'اكتب تعليقاً...',
  'Contribute': 'ساهم',
  'Posting as {name}': 'تنشر باسم {name}',
  'Post author': 'كاتب المنشور',
  'Like': 'إعجاب',
  'Unlike': 'إلغاء الإعجاب',
  'View comments': 'عرض التعليقات',
  'Bookmark': 'حفظ',
  'Remove bookmark': 'إزالة الحفظ',

  // User posts
  'edited': 'مُحرَّر',
  'Edit': 'تعديل',
  'Delete': 'حذف',
  'Deleting…': 'جارٍ الحذف…',
  'Deleting...': 'جارٍ الحذف...',
  'Search knowledge, people, topic...': 'ابحث عن معرفة أو أشخاص أو موضوع...',
  'e.g. maya_chen': 'مثال: maya_chen',
  'Switch to French': 'التبديل إلى الفرنسية',
  'Language': 'اللغة',
  'Cancel': 'إلغاء',
  'Save': 'حفظ',
  'Saving…': 'جارٍ الحفظ…',
  'Are you sure , Delete this post': 'هل أنت متأكد من حذف هذا المنشور؟',
  'Could not save your changes.': 'تعذّر حفظ التغييرات.',
  'Could not delete the post.': 'تعذّر حذف المنشور.',
  'Loading posts': 'جارٍ تحميل المنشورات',
  'Try again': 'حاول مجدداً',
  'Nothing published yet.': 'لم يُنشر شيء بعد.',
  'Your perspective starts here. Write your first post above and it will appear on your profile.':
    'وجهة نظرك تبدأ هنا. اكتب أول منشور أعلاه وسيظهر في ملفك الشخصي.',
  'Be the first to share something worth reading.': 'كن أول من يشارك شيئاً يستحق القراءة.',
  'What do you want to say': 'ماذا تريد أن تقول',
  'at least {n} characters': 'على الأقل {n} حرفاً',
  'Publishing…': 'جارٍ النشر…',
  'Publish': 'نشر',
  'Could not publish this post': 'تعذّر نشر هذا المنشور',
  'Could not load posts.': 'تعذّر تحميل المنشورات.',

  // Messages
  'Sign in to view messages.': 'سجّل الدخول لعرض الرسائل.',
  'Select a conversation': 'اختر محادثة',
  'No messages yet': 'لا رسائل بعد',
  'NO messages yet. Start the conversation!': 'لا رسائل بعد. ابدأ المحادثة!',
  'Search conversations...': 'ابحث في المحادثات...',
  'No conversations yet': 'لا محادثات بعد',
  'No conversation found': 'لم يتم العثور على محادثة',
  'Type a message...': 'اكتب رسالة...',
  'Send': 'إرسال',
  'Conversation {id}': 'محادثة {id}',

  // Misc UI + demo content
  'General': 'عام',
  'Member': 'عضو',
  'Untitled post': 'منشور بلا عنوان',
  'Engineering': 'الهندسة',
  'An error occurred': 'حدث خطأ',
  'Session Expired': 'انتهت الجلسة',
  'Post wont load': 'تعذّر تحميل المنشور',
  'Could not load the user posts': 'تعذّر تحميل منشورات المستخدم',
  'COuld not save the change': 'تعذّر حفظ التغيير',
  'Could not publish the post.': 'تعذّر نشر المنشور.',
  'Could not delete this post.': 'تعذّر حذف هذا المنشور.',
  'Building resilient distributed systems as scale': 'بناء أنظمة موزّعة قابلة للصمود عند التوسّع',
  'Patterns for handling failure, latency, and partition tolerance.': 'أنماط للتعامل مع الأعطال وزمن الاستجابة وتحمّل انقسام الشبكة.',
  'Type-safe API contracts with GraphQL and TypeScript': 'عقود API آمنة النوع مع GraphQL و TypeScript',
  'End-to-end type safety from schema to client.': 'أمان الأنواع من البداية إلى النهاية، من المخطط إلى العميل.',
  'Observability patterns for modern backends': 'أنماط المراقبة للأنظمة الخلفية الحديثة',
  'Logs, metrics, traces - and how to correlate them.': 'السجلات والمقاييس والتتبّعات — وكيف تربط بينها.',
  '3h ago': 'قبل 3 س',
  '1d ago': 'قبل يوم',
  '2d ago': 'قبل يومين',

  // Notifications
  'sent you a message': 'أرسل لك رسالة',
  'message': 'رسالة',
  'System': 'النظام',
  'notification': 'إشعار',
  'TODAY': 'اليوم',
  'EARLIER': 'سابقاً',
  'Mark all as read': 'تحديد الكل كمقروء',
  'Loading notification...': 'جارٍ تحميل الإشعارات...',
  'Retry': 'إعادة المحاولة',
  'No unread notifications': 'لا إشعارات غير مقروءة',
  'No notifications yet': 'لا إشعارات بعد',
  'Unread . {n}': 'غير مقروء . {n}',
  'All': 'الكل',
  'Could not load notifications.': 'تعذّر تحميل الإشعارات.',
  'just now': 'الآن',
  '{n}m ago': 'قبل {n} د',
  '{n}h ago': 'قبل {n} س',
  '{n}d ago': 'قبل {n} ي',
  'Previous': 'السابق',
  'Next': 'التالي',
  'Showing {start}-{end} of {total}': 'عرض {start}-{end} من {total}',

  // Profile
  'Loading profile...': 'جارٍ تحميل الملف...',
  'Your profile': 'ملفك الشخصي',
  'YOUR PUBLIC PRESENCE': 'حضورك العام',
  'posts': 'منشورات',
  'connections': 'اتصالات',
  'followers': 'متابعون',
  'Verified Member': 'عضو موثّق',
  'Joined October 2026': 'انضم في أكتوبر 2026',
  'Edit profile': 'تعديل الملف الشخصي',
  'Building thoughtful software. Interested in reliable systems, clear abstractions, and the decisions behind good engineering.':
    'أبني برمجيات مدروسة. مهتم بالأنظمة الموثوقة والتجريدات الواضحة والقرارات وراء الهندسة الجيدة.',
  'VERIFIED EXPERTISE': 'الخبرة الموثّقة',
  'Expertise': 'الخبرة',
  'AI interview passed': 'تم اجتياز مقابلة الذكاء الاصطناعي',
  'Your badge appears beside your name across posts, conversations, and connections.':
    'تظهر شارتك بجانب اسمك في المنشورات والمحادثات والاتصالات.',
  'More than a résumé.': 'أكثر من سيرة ذاتية.',
  'Let your work and your writing tell the story. Your profile grows with every useful contribution.':
    'دع عملك وكتاباتك تروي القصة. ينمو ملفك مع كل مساهمة مفيدة.',

  // Settings
  'Loading...': 'جارٍ التحميل...',
  'ACCOUNT /': 'الحساب /',
  'PUBLIC PROFILE': 'الملف العام',
  'Manage your account, security, and preferences.': 'أدر حسابك وأمانك وتفضيلاتك.',
  'Update failed.': 'فشل التحديث.',
  'server down try later': 'الخادم متوقف، حاول لاحقاً',
  'Username updated.': 'تم تحديث اسم المستخدم.',
  'Password does not match': 'كلمة المرور غير متطابقة',
  'Password has beed updated': 'تم تحديث كلمة المرور',
  'Password Update failed.': 'فشل تحديث كلمة المرور.',
  'Permanently delete your account? This cannot be undone.': 'حذف حسابك نهائياً؟ لا يمكن التراجع عن ذلك.',
  'Delete failed.': 'فشل الحذف.',
  'server down try later.': 'الخادم متوقف، حاول لاحقاً.',
  'Upload Failed.': 'فشل الرفع.',
  'Avatar Updated.': 'تم تحديث الصورة.',
  'Server down.': 'الخادم متوقف.',
  'Profile picture': 'صورة الملف الشخصي',
  'Uploading...': 'جارٍ الرفع...',
  'Upload': 'رفع',
  'Upload photo': 'رفع صورة',
  '3–20 characters. This is your public handle.': 'من 3 إلى 20 حرفاً. هذا اسمك العام.',
  'Saving...': 'جارٍ الحفظ...',
  'Changing your password logs out all other devices.': 'تغيير كلمة المرور يسجّل الخروج من جميع الأجهزة الأخرى.',
  'Current password': 'كلمة المرور الحالية',
  'New password (min 8 characters)': 'كلمة مرور جديدة (8 أحرف على الأقل)',
  'Confirm new password': 'تأكيد كلمة المرور الجديدة',
  'Updating...': 'جارٍ التحديث...',
  'Change password': 'تغيير كلمة المرور',
  'Delete account': 'حذف الحساب',
  'Permanently removes your account, all posts, and pending resets. This cannot be undone.':
    'يزيل حسابك نهائياً وكل المنشورات وعمليات إعادة التعيين المعلقة. لا يمكن التراجع.',
  'Confirm with your password': 'أكّد بكلمة المرور',
  'Type "Delete Account" and then confirm': 'اكتب "Delete Account" ثم أكّد',
  'Type "Delete Account" in the box below and then confirm to delete your account.':
    'اكتب "Delete Account" في المربع أدناه ثم أكّد لحذف حسابك.',
  'Confirm Account Deletion': 'تأكيد حذف الحساب',
  'This action is permanent and cannot be undone.': 'هذا الإجراء نهائي ولا يمكن التراجع عنه.',
  'All of your profile data, posts, messages, and active sessions will be permanently erased immediately.':
    'سيتم مسح جميع بيانات ملفك الشخصي ومنشوراتك ورسائلك وجلساتك النشطة نهائياً على الفور.',
  'Type "Delete Account" to confirm': 'اكتب "Delete Account" للتأكيد',
  'Enter the 6-digit code from your authenticator app to authorize deletion.':
    'أدخل الرمز المكون من 6 أرقام من تطبيق المصادقة لتأكيد الحذف.',
  'Email verification code': 'رمز التحقق عبر البريد الإلكتروني',
  'Send a 6-digit verification code to': 'إرسال رمز تحقق من 6 أرقام إلى',
  'Resend in': 'إعادة الإرسال خلال',
  'Resend code': 'إعادة إرسال الرمز',
  'Send code': 'إرسال الرمز',
  'Enter the 6-digit code sent to your email': 'أدخل الرمز المكون من 6 أرقام المرسل إلى بريدك الإلكتروني',
  'Verification code sent to your email.': 'تم إرسال رمز التحقق إلى بريدك الإلكتروني.',
  'Permanently Delete': 'حذف نهائي',

  // Create post
  'Title': 'العنوان',
  'Enter your post title': 'أدخل عنوان المنشور',
  'Topic': 'الموضوع',
  'Content': 'المحتوى',
  '+ Paragraph': '+ فقرة',
  '+ Heading': '+ عنوان',
  '+ Quote': '+ اقتباس',
  'Write your paragraph': 'اكتب فقرتك',
  'Heading': 'عنوان',
  'Quote text...': 'نص الاقتباس...',
  'Preview': 'معاينة',
  'Back to Editor': 'العودة إلى المحرر',
  'Title is required.': 'العنوان مطلوب.',
  'Write at least 10 characters.': 'اكتب 10 أحرف على الأقل.',
  'Failed to publish post': 'تعذّر نشر المنشور',
  'Publishing...': 'جارٍ النشر...',
  'Distributed Systems': 'الأنظمة الموزعة',
  'Software Engineering': 'هندسة البرمجيات',
  'AI & ML': 'الذكاء الاصطناعي وتعلّم الآلة',
  'Backend': 'الواجهة الخلفية',
  'Frontend': 'الواجهة الأمامية',
  'DevOps': 'ديف أوبس',
  'Security': 'الأمن',

  // OAuth Errors
  'Sign-in cancelled': 'تم إلغاء تسجيل الدخول',
  'You cancelled the Google sign-in. No changes were made.': 'لقد ألغيت تسجيل الدخول عبر Google. لم يتم إجراء أي تغييرات.',
  'Security check failed': 'فشل التحقق الأمني',
  'Your sign-in session expired or was interrupted. Please start again.': 'انتهت جلسة تسجيل الدخول أو تمت مقاطعتها. يرجى البدء من جديد.',
  'Back to login': 'العودة لتسجيل الدخول',
  'Email not verified': 'البريد الإلكتروني غير موثّق',
  "Your Google email isn't verified. Verify it with Google, then try again.": 'بريدك الإلكتروني على Google غير موثّق. قم بتوثيقه ثم حاول مرة أخرى.',
  'Email already registered': 'البريد الإلكتروني مسجل مسبقاً',
  'An account with this email already exists. Log in with your email and password instead.': 'يوجد حساب بهذا البريد الإلكتروني بالفعل. سجّل الدخول باستخدام بريدك وكلمة المرور.',
  'Log in with password': 'تسجيل الدخول بكلمة المرور',
  'Google sign-in failed': 'فشل تسجيل الدخول عبر Google',
  "We couldn't complete the sign-in with Google. Please try again in a moment.": 'تعذّر إكمال تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى بعد قليل.',
  'Account creation failed': 'فشل إنشاء الحساب',
  "We couldn't create your account. Please try again or register with email.": 'تعذّر إنشاء حسابك. يرجى المحاولة مرة أخرى أو التسجيل بالبريد الإلكتروني.',
  'Register': 'إنشاء حساب',
  'Something went wrong': 'حدث خطأ ما',
  'An unknown error happened during sign-in.': 'حدث خطأ غير معروف أثناء تسجيل الدخول.',

  // Search & Public Profile
  'Search': 'بحث',
  'Results for "{q}"': 'نتائج البحث عن "{q}"',
  'Search posts and users': 'ابحث في المنشورات والمستخدمين',
  'Search posts and users...': 'ابحث في المنشورات والمستخدمين...',
  'Clear search': 'مسح البحث',
  'Searching...': 'جارٍ البحث...',
  'No results found for "{q}"': 'لا توجد نتائج لـ "{q}"',
  'Users': 'المستخدمون',
  'Posts': 'المنشورات',
  'View all results for "{q}"': 'عرض جميع النتائج لـ "{q}"',
  'Type a keyword, topic, or username to search Verity.': 'اكتب كلمة مفتاحية أو موضوعاً أو اسم مستخدم للبحث.',
  'Search categories': 'فئات البحث',
  'Clear filters': 'مسح الفلاتر',
  'Sort by': 'ترتيب حسب',
  'Relevance': 'الأكثر صلة',
  'Most recent': 'الأحدث',
  'Most liked': 'الأكثر إعجاباً',
  'Date': 'التاريخ',
  'Any time': 'أي وقت',
  'Past 24 hours': 'آخر 24 ساعة',
  'Past week': 'الأسبوع الماضي',
  'Past month': 'الشهر الماضي',
  'All expertise': 'جميع التخصصات',
  'Has comments': 'يحتوي على تعليقات',
  'Could not complete search.': 'تعذّر إكمال البحث.',
  'Search query must be {max} characters or fewer.': 'يجب ألا يتجاوز نص البحث {max} حرف.',
  'Try different keywords or clear your active filters.': 'جرّب كلمات مفتاحية أخرى أو امسح الفلاتر النشطة.',
  'See all users': 'عرض جميع المستخدمين',
  'Message': 'مراسلة',
  'Opening...': 'جارٍ الفتح...',
  'Search results pagination': 'ترقيم صفحات نتائج البحث',
  'User not found.': 'المستخدم غير موجود.',
  'Back to feed': 'العودة إلى الخلاصة',
  'Joined {date}': 'انضم في {date}',

  // Presence
  'Online': 'متصل',
  'Offline': 'غير متصل',

  // Interview
  'Interview Complete': 'اكتملت المقابلة',
  'Your AI interview has been verified successfully.': 'تم توثيق مقابلة الذكاء الاصطناعي الخاصة بك بنجاح.',
  'Browse Feed': 'تصفح الخلاصة',
  'Create Post': 'إنشاء منشور',
  'Interview Not Passed': 'لم يتم اجتياز المقابلة',
  'Verification Unsuccessful': 'فشل التوثيق',
  'Your AI interview did not meet the verification threshold this time. Review the areas below and try again when you are ready.':
    'لم تستوفِ مقابلة الذكاء الاصطناعي حدّ التوثيق هذه المرة. راجع الملاحظات أدناه وحاول مجدداً عندما تكون مستعداً.',
  'Score: {score}%': 'النتيجة: {score}%',
  'You can retake the interview after {date}.': 'يمكنك إعادة المقابلة بعد {date}.',
  'Feedback Summary': 'ملخص الملاحظات',
  'Retake Interview': 'إعادة المقابلة',
  'Back to Feed': 'العودة إلى الخلاصة',

  // 2FA
  'Two-Factor Authentication (2FA)': 'المصادقة الثنائية (2FA)',
  'Protect your account with a 6-digit code from an authenticator app (Google Authenticator, Authy, 1Password).':
    'احمِ حسابك برمز مكوّن من 6 أرقام من تطبيق مصادقة (Google Authenticator أو Authy أو 1Password).',
  'Enabled': 'مفعّلة',
  'Disabled': 'غير مفعّلة',
  'Generating QR code...': 'جارٍ إنشاء رمز QR...',
  'Enable 2FA': 'تفعيل المصادقة الثنائية',
  '2FA QR Code': 'رمز QR للمصادقة الثنائية',
  '1. Scan this QR code with your authenticator app, or enter the setup key manually:':
    '1. امسح رمز QR هذا بتطبيق المصادقة، أو أدخل مفتاح الإعداد يدوياً:',
  'Copied': 'تم النسخ',
  'Copy': 'نسخ',
  '2. Enter the 6-digit code generated by your app below to activate 2FA.':
    '2. أدخل الرمز المكوّن من 6 أرقام من التطبيق أدناه لتفعيل المصادقة الثنائية.',
  'Verification code': 'رمز التحقق',
  'Verify & Activate': 'تحقق وفعّل',
  'Disable 2FA': 'تعطيل المصادقة الثنائية',
  'Confirm your current password and enter a 6-digit code from your authenticator app to disable 2FA.':
    'أكّد كلمة المرور الحالية وأدخل رمزاً من 6 أرقام من تطبيق المصادقة لتعطيل المصادقة الثنائية.',
  'Enter a 6-digit code from your authenticator app to disable 2FA.':
    'أدخل رمزاً من 6 أرقام من تطبيق المصادقة لتعطيل المصادقة الثنائية.',
  '6-digit authenticator code': 'رمز التطبيق المكوّن من 6 أرقام',
  'Disabling...': 'جارٍ التعطيل...',
  'Confirm Disable': 'تأكيد التعطيل',
  'Could not start 2FA setup.': 'تعذّر بدء إعداد المصادقة الثنائية.',
  'Enter the 6-digit code from your authenticator app.': 'أدخل الرمز المكوّن من 6 أرقام من تطبيق المصادقة.',
  'Invalid verification code.': 'رمز التحقق غير صالح.',
  'Invalid verification code': 'رمز التحقق غير صالح.',
  'Two-factor authentication is already enabled': 'المصادقة الثنائية مفعّلة بالفعل.',
  'Two-factor setup has not been started': 'لم يبدأ إعداد المصادقة الثنائية بعد.',
  '2FA session expired. Please log in again.': 'انتهت جلسة التحقق بخطوتين. يرجى تسجيل الدخول مرة أخرى.',
  'Invalid 2FA session': 'جلسة التحقق بخطوتين غير صالحة.',
  'Two-factor authentication is not enabled': 'المصادقة الثنائية غير مفعّلة.',
  'Current password is incorrect': 'كلمة المرور الحالية غير صحيحة.',
  'Two-factor authentication is now enabled.': 'تم تفعيل المصادقة الثنائية بنجاح.',
  'Could not disable 2FA.': 'تعذّر تعطيل المصادقة الثنائية.',
  'Two-factor authentication has been disabled.': 'تم تعطيل المصادقة الثنائية.',
  'Two-Factor Verification': 'التحقق بخطوتين',
  'Enter the 6-digit code from your authenticator app to finish logging in.':
    'أدخل الرمز المكوّن من 6 أرقام من تطبيق المصادقة لإتمام تسجيل الدخول.',
  'Verify & Log In': 'تحقق وسجّل الدخول',
  'VERIFICATION / INTERVIEW': 'التحقق / المقابلة',
  'Assessment Score': 'نتيجة التقييم',
  'How to Prepare for Your Next Attempt': 'كيف تستعد للمحاولة القادمة',
  'Walk through your reasoning step by step instead of jumping straight to the final answer.':
    'اشرح خطوات تفكيرك بالتدريج بدلاً من الانتقال مباشرة إلى الإجابة النهائية.',
  'Back up your points with concrete examples from projects or systems you have worked on.':
    'ادعم نقاطك بأمثلة واقعية من مشاريع أو أنظمة عملت عليها.',
  'Address trade-offs, edge cases, and failure modes when explaining your approach.':
    'تطرّق إلى المفاضلات والحالات الحدّية وأنماط الأعطال عند شرح مقاربتك.',
  'Read-Only Access': 'وضع القراءة فقط',
  'Your AI interview did not meet the verification threshold this time. While unverified, your account is in read-only mode—you can still browse posts, search, and manage your settings.':
    'لم تستوفِ مقابلة الذكاء الاصطناعي حدّ التوثيق هذه المرة. حسابك حالياً في وضع القراءة فقط — لا يزال بإمكانك تصفح المنشورات والبحث وإدارة إعداداتك.',
  'Days': 'أيام',
  'Hours': 'ساعات',
  'Minutes': 'دقائق',
  'Seconds': 'ثوانٍ',
  'Next retake unlocks in': 'تُفتح المحاولة القادمة بعد',
  'Cooldown complete — you can retake the interview now.': 'انتهت فترة الانتظار — يمكنك إعادة المقابلة الآن.',
  'Attempt #{count} · Current wait: {current}h (doubles to {next}h if failed again).':
    'المحاولة رقم {count} · الانتظار الحالي: {current} ساعة (يتضاعف إلى {next} ساعة عند الإخفاق مجدداً).',
  'Locked ({time})': 'مقفل ({time})',
  'Browse Feed (Read-Only)': 'تصفح الخلاصة (قراءة فقط)',
  'Retake locked ({time})': 'إعادة المقابلة مقفلة ({time})',
  'Retake': 'إعادة',
  'Read-Only Mode': 'وضع القراءة فقط',
  'Verification Ready': 'جاهز للتوثيق',
  'Unlocks in {time}': 'يُفتح بعد {time}',
  'Cooldown complete — start now': 'انتهى الانتظار — ابدأ الآن',
  'Read-only mode: pass the verification interview to publish posts, comment, or message.':
    'وضع القراءة فقط: اجتز مقابلة التوثيق لنشر المنشورات أو التعليق أو المراسلة.',
  'View cooldown ({time})': 'عرض وقت الانتظار ({time})',
  'Publishing is disabled while your account is in read-only mode.':
    'النشر معطّل بينما حسابك في وضع القراءة فقط.',
  'View Status': 'عرض الحالة',
  'Read-only mode: pass the verification interview to interact.':
    'وضع القراءة فقط: اجتز مقابلة التوثيق للتفاعل.',
  'Read-only mode: pass the verification interview to post or interact.':
    'وضع القراءة فقط: اجتز مقابلة التوثيق للنشر أو التفاعل.',
  'Read-only mode: pass the verification interview to join the discussion.':
    'وضع القراءة فقط: اجتز مقابلة التوثيق للمشاركة في النقاش.',
  'Read-only mode: pass the verification interview to send messages.':
    'وضع القراءة فقط: اجتز مقابلة التوثيق لإرسال الرسائل.',
  'Full Access Unlocked': 'تم فتح الوصول الكامل',
  'Your AI interview has been verified successfully. Your account now has full access across the platform.':
    'تم التحقق من مقابلة الذكاء الاصطناعي بنجاح. أصبح لحسابك الآن وصول كامل عبر المنصة.',
  'What You Can Do Now': 'ما يمكنك فعله الآن',
  'Publish posts, share insights, and contribute to discussions in your field.':
    'انشر المقالات، وشارك الرؤى، وساهم في النقاشات في مجالك.',
  'Comment, react, and connect directly with other verified experts.':
    'علّق وتفاعل وتواصل مباشرةً مع خبراء موثّقين آخرين.',
  'Send direct messages and build your professional network.':
    'أرسل رسائل مباشرة وابنِ شبكتك المهنية.',
  'Show password': 'إظهار كلمة المرور',
  'Hide password': 'إخفاء كلمة المرور',

  // Friends / Public Profile
  'User not found': 'المستخدم غير موجود',
  'Connected': 'متصل',
  'Request sent': 'تم إرسال الطلب',
  'Review their request': 'مراجعة طلبهم',
  'Add friend': 'إضافة صديق',
  'Could not send request': 'تعذّر إرسال الطلب',
  'Share profile link': 'مشاركة رابط الملف الشخصي',
  'Share profile': 'مشاركة الملف الشخصي',
  'Link copied': 'تم نسخ الرابط',

  // Connections / Friends Page
  'YOUR NETWORK': 'شبكتك',
  'Connections': 'جهات الاتصال',
  'Connection requests': 'طلبات التواصل',
  'Manage and engage with your network.': 'أدِر شبكتك وتفاعل معها.',
  'A new perspective starts with a connection. Choose who joins your network.':
    'تبدأ الرؤية الجديدة بتواصل. اختر من ينضم إلى شبكتك.',
  'Connection views': 'طرق عرض التواصل',
  'My connections': 'جهات اتصالي',
  'Requests': 'الطلبات',
  '{count} connection': '{count} جهة اتصال',
  '{count} connections': '{count} جهات اتصال',
  '{count} pending request': '{count} طلب معلّق',
  '{count} pending requests': '{count} طلبات معلّقة',
  'Newest first': 'الأحدث أولاً',
  'Oldest first': 'الأقدم أولاً',
  'No connections yet.': 'لا توجد جهات اتصال بعد.',
  'No pending requests.': 'لا توجد طلبات معلّقة.',
  'Sent requests ({count})': 'الطلبات المرسلة ({count})',
  'Pending response': 'بانتظار الرد',
  "Showing {count} request · People aren't notified when you decline their request.":
    'عرض {count} طلب · لا يتم إشعار الأشخاص عند رفض طلبهم.',
  "Showing {count} requests · People aren't notified when you decline their request.":
    'عرض {count} طلبات · لا يتم إشعار الأشخاص عند رفض طلبهم.',
  'Received {time}': 'تم الاستلام {time}',
  'Connected {date}': 'تم التواصل {date}',
  '{count} mutual connection': '{count} جهة اتصال مشتركة',
  '{count} mutual connections': '{count} جهات اتصال مشتركة',
  'Decline': 'رفض',
  'Accept': 'قبول',
  'Remove': 'إزالة',
  'Profile': 'الملف الشخصي',
  'Could not load sent requests, Refresh to try again.':
    'تعذّر تحميل الطلبات المرسلة، حدّث الصفحة للمحاولة مجدداً.',
  'Could not load your account': 'تعذّر تحميل حسابك',
  'Could not accept the request. Please try again.':
    'تعذّر قبول الطلب. يرجى المحاولة مجدداً.',
  'Could not decline the request. Please try again.':
    'تعذّر رفض الطلب. يرجى المحاولة مجدداً.',
  'Request accepted, Refresh to see your updated connections.':
    'تم قبول الطلب، حدّث الصفحة لرؤية جهات اتصالك المحدّثة.',
  'Could not remove friend. Please try again.':
    'تعذّر إزالة الصديق. يرجى المحاولة مجدداً.',
  'Could not cancel the request. Please try again.':
    'تعذّر إلغاء الطلب. يرجى المحاولة مجدداً.',

  // 404 Not Found
  'Error 404': 'خطأ 404',
  'Page not found': 'الصفحة غير موجودة',
  'The page you are looking for does not exist or may have been moved.':
    'الصفحة التي تبحث عنها غير موجودة أو ربما تم نقلها.',
  'Post not found': 'المنشور غير موجود',
  'The post you are looking for does not exist or may have been deleted.':
    'المنشور الذي تبحث عنه غير موجود أو ربما تم حذفه.',
  'Profile not found': 'الملف الشخصي غير موجود',
  'The profile you are looking for does not exist or may have been removed.':
    'الملف الشخصي الذي تبحث عنه غير موجود أو ربما تم حذفه.',
  'Go to Feed': 'الذهاب إلى الرئيسية',
  'Go Back': 'العودة',

  // Missing UI, API Keys, Feed, Explore, Chat & Theme strings
  'Open navigation menu': 'فتح قائمة التنقل',
  'Close navigation menu': 'إغلاق قائمة التنقل',
  'Toggle navigation menu': 'تبديل قائمة التنقل',
  'Switch to dark mode': 'التبديل إلى الوضع الداكن',
  'Switch to light mode': 'التبديل إلى الوضع الفاتح',
  'All Topics': 'جميع المواضيع',
  'Curated weekly': 'مختارة أسبوعياً',
  'Follow your curiosity.': 'اتبع فضولك.',
  'Ideas worth your attention': 'أفكار تستحق انتباهك',
  'Load more': 'تحميل المزيد',
  'No posts yet. Create the first one!': 'لا توجد منشورات بعد. أنشئ أول منشور!',
  'Share an insight, question, or reflection...': 'شارك فكرة أو سؤالاً أو تأملاً...',
  "You're all caught up.": 'لقد اطّلعت على كل جديد.',
  'Connect': 'تواصل',
  'Could not load friendship status': 'تعذّر تحميل حالة الصداقة',
  'Are you sure you want to delete this post?': 'هل أنت متأكد أنك تريد حذف هذا المنشور؟',
  'Back to conversations': 'العودة إلى المحادثات',
  'Someone': 'شخص ما',
  'Connection lost. Reconnecting... Messages cannot be sent until the connection is back.':
    'انقطع الاتصال. جارٍ إعادة الاتصال... لا يمكن إرسال الرسائل حتى يعود الاتصال.',
  'Message could not be sent.': 'تعذّر إرسال الرسالة.',
  'No response from the server. Message not sent.': 'لا يوجد رد من الخادم. لم يتم إرسال الرسالة.',
  "You're offline. Message not sent.": 'أنت غير متصل بالإنترنت. لم يتم إرسال الرسالة.',
  'Not delivered': 'لم يتم التسليم',
  '{name} is typing': '{name} يكتب الآن',
  '{names} are typing': '{names} يكتبون الآن',
  'Bio': 'النبذة التعريفية',
  'Bio updated.': 'تم تحديث النبذة التعريفية.',
  'Tell others a bit about yourself...': 'أخبر الآخرين قليلاً عن نفسك...',
  'Up to 300 characters. Shown on your public profile.': 'حتى 300 حرف. تظهر في ملفك الشخصي العام.',
  'Delete Account': 'حذف الحساب',
  'Public API Keys': 'مفاتيح API العامة',
  'API Docs': 'وثائق API',
  'Authenticate requests to /api/v1/posts using the X-API-Key header.':
    'قم بمصادقة الطلبات إلى /api/v1/posts باستخدام ترويسة X-API-Key.',
  'Key name (e.g. CLI script)': 'اسم المفتاح (مثل: سكربت CLI)',
  '7 days': '7 أيام',
  '30 days': '30 يوماً',
  '90 days': '90 يوماً',
  '365 days': '365 يوماً',
  'No expiration': 'بدون انتهاء صلاحية',
  'Create key': 'إنشاء مفتاح',
  'Creating...': 'جارٍ الإنشاء...',
  'Loading API keys...': 'جارٍ تحميل مفاتيح API...',
  'No API keys yet.': 'لا توجد مفاتيح API بعد.',
  'Created': 'تاريخ الإنشاء',
  'Last used': 'آخر استخدام',
  'Expires': 'ينتهي في',
  'Revoke': 'إلغاء',
  'Revoking...': 'جارٍ الإلغاء...',
  'Dismiss': 'إغلاق',
  'Key created — copy it now, it will not be shown again.':
    'تم إنشاء المفتاح — انسخه الآن، لن يتم عرضه مرة أخرى.',
  'API key name cannot be blank.': 'لا يمكن أن يكون اسم مفتاح API فارغاً.',
  'API key revoked.': 'تم إلغاء مفتاح API.',
  'Failed to load API keys.': 'فشل تحميل مفاتيح API.',
  'Could not create API key.': 'تعذّر إنشاء مفتاح API.',
  'Could not revoke API key.': 'تعذّر إلغاء مفتاح API.',
  'Copy failed. Please copy the key manually.': 'فشل النسخ. يرجى نسخ المفتاح يدوياً.',

  // Post, Discussion, Interview & API Errors
  'Invalid post ID.': 'معرّف المنشور غير صالح.',
  'Failed to save post': 'فشل حفظ المنشور',
  'Write at least {n} characters.': 'اكتب {n} حرفاً على الأقل.',
  'Post must be {n} characters or fewer.': 'يجب أن يكون المنشور {n} حرفاً أو أقل.',
  'Discard unsaved changes?': 'تجاهل التغييرات غير المحفوظة؟',
  'Something went wrong. Please try again.': 'حدث خطأ ما. يرجى المحاولة مجدداً.',
  'Could not update the like.': 'تعذّر تحديث الإعجاب.',
  'Could not delete this comment.': 'تعذّر حذف هذا التعليق.',
  'Failed to start interview': 'فشل بدء المقابلة',
  'Failed to save answer': 'فشل حفظ الإجابة',
  'Request failed': 'فشل الطلب',
  'Could not load the user posts.': 'تعذّر تحميل منشورات المستخدم.',
  'Could not save the changes.': 'تعذّر حفظ التغييرات.',
  'Failed to fetch current user ({status})': 'فشل جلب المستخدم الحالي ({status})',
  'Failed to fetch connections ({status})': 'فشل جلب جهات الاتصال ({status})',
  'Failed to fetch incoming requests ({status})': 'فشل جلب الطلبات الواردة ({status})',
  'Could not accept friend request ({status})': 'تعذّر قبول طلب الصداقة ({status})',
  'Could not decline friend request ({status})': 'تعذّر رفض طلب الصداقة ({status})',
  'Could not send friend request ({status})': 'تعذّر إرسال طلب الصداقة ({status})',
  'Could not remove friend ({status})': 'تعذّر إزالة الصديق ({status})',
  'Could not load sent requests ({status})': 'تعذّر تحميل الطلبات المرسلة ({status})',
  'Could not cancel friend request ({status})': 'تعذّر إلغاء طلب الصداقة ({status})',
  'Could not load that profile ({status})': 'تعذّر تحميل ذلك الملف الشخصي ({status})',

  // Backend Auth & Account Errors
  'Not authenticated': 'غير مصادق عليه',
  'Invalid or expired token': 'الرمز غير صالح أو منتهي الصلاحية',
  'User no longer exists': 'لم يعد المستخدم موجوداً',
  'Session revoked': 'تم إلغاء الجلسة',
  'Too many failed 2FA attempts. Please try again later.':
    'محاولات تحقق ثنائي فاشلة كثيرة جداً. يرجى المحاولة لاحقاً.',
  'Invalid': 'غير صالح',
  'Password too long': 'كلمة المرور طويلة جداً',
  'Password is too long': 'كلمة المرور طويلة جداً',
  'Invalid email or password': 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
  'No refresh token': 'لا يوجد رمز تحديث',
  'Invalid refresh token': 'رمز التحديث غير صالح',
  'Email or username Already in Use.': 'البريد الإلكتروني أو اسم المستخدم مستخدم بالفعل.',
  'Two-factor authentication is enabled. Use your 6-digit authenticator code instead.':
    'المصادقة الثنائية مفعّلة. استخدم رمز تطبيق المصادقة المكوّن من 6 أرقام بدلاً من ذلك.',
  'Please wait before requesting another verification code.':
    'يرجى الانتظار قبل طلب رمز تحقق آخر.',
  "Couldn't generate verification code": 'تعذّر إنشاء رمز التحقق',
  'Type "Delete Account" and confirm': 'اكتب "Delete Account" وأكّد',
  'Invalid or expired verification code': 'رمز التحقق غير صالح أو منتهي الصلاحية',
  'Verification code has expired. Request a new code.':
    'انتهت صلاحية رمز التحقق. اطلب رمزاً جديداً.',
  "Couldn't delete account": 'تعذّر حذف الحساب',
  'Username already taken': 'اسم المستخدم محجوز بالفعل',
  'Could not update bio': 'تعذّر تحديث النبذة التعريفية',
  'Bio contains invalid control characters': 'تحتوي النبذة التعريفية على أحرف تحكم غير صالحة',
  'Bio must be at most 300 characters': 'يجب ألا تتجاوز النبذة التعريفية 300 حرف',
  'Invalid Password': 'كلمة المرور غير صحيحة',
  'Invalid image file': 'ملف صورة غير صالح',
  "File type isn't allowed": 'نوع الملف غير مسموح به',
  "File isn't allowed": 'الملف غير مسموح به',
  'File exceeds 5 MB': 'حجم الملف يتجاوز 5 ميغابايت',
  'Could not save avatar': 'تعذّر حفظ الصورة الشخصية',

  // Pydantic Validation Errors
  'Field required': 'هذا الحقل مطلوب',
  'String should have at least {n} characters': 'يجب أن يحتوي النص على {n} أحرف على الأقل',
  'String should have at most {n} characters': 'يجب ألا يتجاوز النص {n} حرفاً',
  'Please enter a valid email address.': 'يرجى إدخال عنوان بريد إلكتروني صالح.',
  'Username may only contain letters, numbers, underscores, and hyphens.':
    'يمكن أن يحتوي اسم المستخدم على أحرف وأرقام وشرطات سفلية وواصلات فقط.',
  'Invalid format.': 'تنسيق غير صالح.',
  'Input should be a valid string': 'يجب أن يكون الإدخال نصاً صالحاً',
  'Input should be a valid integer': 'يجب أن يكون الإدخال رقماً صحيحاً',
  'Input should be greater than 0': 'يجب أن تكون القيمة أكبر من 0',
  // Notifications
  'liked your post': 'أعجب بمنشورك',
  'commented on your post': 'علّق على منشورك',
  'replied to your comment': 'ردّ على تعليقك',
  'edited a comment on your post': 'عدّل تعليقاً على منشورك',
  'edited a reply to your comment': 'عدّل رداً على تعليقك',
  'deleted a comment on your post': 'حذف تعليقاً على منشورك',
  'deleted a reply to your comment': 'حذف رداً على تعليقك',
  'liked your comment': 'أعجب بتعليقك',
  'created a new post': 'نشر منشوراً جديداً',
  'updated a post': 'حدّث منشوراً',
  'deleted a post': 'حذف منشوراً',
  'sent you a friend request': 'أرسل لك طلب صداقة',
  'accepted your friend request': 'قبل طلب صداقتك',
  'declined your friend request': 'رفض طلب صداقتك',
  'canceled their friend request': 'ألغى طلب صداقته',
  'removed you from their friends': 'أزالك من قائمة أصدقائه',
  // Interview
  'AI Expertise Interview': 'مقابلة التحقق بالذكاء الاصطناعي',
  'Loading interview...': 'جارٍ تحميل المقابلة...',
  'You will be asked 3 tailored questions based on your area of expertise. Answer each question to continue.':
    'ستُطرح عليك 3 أسئلة مخصصة بناءً على مجال خبرتك. أجب عن كل سؤال للمتابعة.',
  'Your answer': 'إجابتك',
  'Type your answer here': 'اكتب إجابتك هنا',
  'Start Interview': 'بدء المقابلة',
  'Generating question...': 'جارٍ توليد السؤال...',
  'Retry question': 'إعادة المحاولة',
  'Submit Answer': 'إرسال الإجابة',
  'Finish Interview': 'إنهاء المقابلة',
  'Submit Interview': 'إرسال المقابلة',
  'Interview complete.': 'اكتملت المقابلة.',
  'Practice complete': 'اكتمل التدريب',
  'AI evaluation: passed.': 'تقييم الذكاء الاصطناعي: ناجح.',
  'AI evaluation: not passed.': 'تقييم الذكاء الاصطناعي: لم ينجح.',
  'Your answers are saved. The AI grade is unavailable.': 'تم حفظ إجاباتك. تقييم الذكاء الاصطناعي غير متاح حالياً.',
  'Could not refresh your account. Please try again.': 'تعذّر تحديث حسابك. يرجى المحاولة مرة أخرى.',
  'Opening feed...': 'جارٍ فتح الخلاصة...',
  'Continue to feed': 'المتابعة إلى الخلاصة',
  'Interview - Question {current} of {total}': 'المقابلة - السؤال {current} من {total}',
  'Too many requests. Please try again shortly.': 'طلبات كثيرة جداً. يرجى المحاولة مجدداً بعد قليل.',
  'Could not save your answer.': 'تعذّر حفظ إجابتك.',
  // Comments & Post Editor
  '{count} comments': '{count} تعليقات',
  'No comments yet. Start the discussion.': 'لا توجد تعليقات بعد. ابدأ النقاش.',
  'Posting...': 'جارٍ النشر...',
  'Post reply': 'نشر الرد',
  'Write a comment': 'اكتب تعليقاً',
  'Edit comment': 'تعديل التعليق',
  'Edit your comment...': 'عدّل تعليقك...',
  'Reply to {name}...': 'الرد على {name}...',
  'Reply to {name}': 'الرد على {name}',
  'Share your perspective, operational failure modes, or trade-offs...': 'شارك وجهة نظرك أو خبراتك أو تحليلك...',
  'Comment by {name}': 'تعليق من {name}',
  'Author': 'الكاتب',
  'Replying to': 'رداً على',
  'More options': 'المزيد من الخيارات',
  'Confirm delete': 'تأكيد الحذف',
  'Show {count} reply': 'عرض رد واحد',
  'Show {count} replies': 'عرض {count} ردود',
  'Hide {count} reply': 'إخفاء رد واحد',
  'Hide {count} replies': 'إخفاء {count} ردود',
  'Show {count} more reply': 'عرض رد إضافي واحد',
  'Show {count} more replies': 'عرض {count} ردود إضافية',
  'Formatting options': 'خيارات التنسيق',
  'Bold': 'عريض',
  'Italic': 'مائل',
  'Insert link': 'إدراج رابط',
  'Code': 'كود',
  'Inline code': 'كود مضمّن',
  'Add heading': 'إضافة عنوان',
  'Blockquote': 'اقتباس',
  'Add quote': 'إضافة اقتباس',
  'Paragraph': 'فقرة',
  'Add paragraph': 'إضافة فقرة',
  'Give your idea a title...': 'امنح فكرتك عنواناً...',
  'Share an insight, challenge an assumption, or explain something only experience could teach you...':
    'شارك فكرة أو تحدّ افتراضاً أو اشرح شيئاً علّمتك إياه الخبرة...',
  'Continue writing...': 'تابع الكتابة...',
  'Section heading...': 'عنوان القسم...',
  'Remove block': 'إزالة الكتلة',
  'Back to editor': 'العودة إلى المحرر',
  'Draft': 'مسودة',
  'Verified Expert': 'خبير موثّق',
  'Anonymous': 'مجهول',
  'Revoke API key "{name}"?': 'هل تريد إلغاء مفتاح API "{name}"؟',
  "You don't have permission to edit this post.": 'ليس لديك صلاحية لتعديل هذا المنشور.',
  'View post': 'عرض المنشور',
  '3–20 characters: letters, numbers, underscores, or hyphens.': '3–20 حرفاً: أحرف أو أرقام أو شرطات سفلية أو واصلات.',
  'Last updated: 8 December 2026': 'آخر تحديث: 8 ديسمبر 2026',
  '1. Data we collect': '1. البيانات التي نجمعها',
  '2. How we use your data': '2. كيف نستخدم بياناتك',
  '3. Cookies and local storage': '3. ملفات تعريف الارتباط والتخزين المحلي',
  '4. Third-party services': '4. خدمات الطرف الثالث',
  '5. Retention and deletion': '5. الاحتفاظ بالبيانات وحذفها',
  '6. Your choices and rights': '6. خياراتك وحقوقك',
  '7. Security': '7. الأمان',
  '8. Children': '8. الأطفال',
  '9. Changes to this policy': '9. التغييرات على هذه السياسة',
  '10. Contact': '10. التواصل',
  '1. Acceptance': '1. القبول',
  '2. The service': '2. الخدمة',
  '3. Your account': '3. حسابك',
  '4. Acceptable use': '4. الاستخدام المقبول',
  '5. Your content': '5. محتواك',
  '6. Verification interview and badge': '6. مقابلة التحقق والشارة',
  '7. Third-party services': '7. خدمات الطرف الثالث',
  '8. Termination': '8. إنهاء الحساب',
  '9. Disclaimers': '9. إخلاء المسؤولية',
  '10. Limitation of liability': '10. تحديد المسؤولية',
  '11. Changes': '11. التغييرات',
  '12. Contact': '12. التواصل',

  // Additional UI, editor, discussion, interview & legal strings
  'Save changes': 'حفظ التغييرات',
  'Newest': 'الأحدث',
  'Oldest': 'الأقدم',
  'Author first': 'الكاتب أولاً',
  'Avatar for {name}': 'صورة {name}',
  'Back': 'رجوع',
  'Guest': 'زائر',
  'Pagination': 'ترقيم الصفحات',
  'Notifications pagination': 'ترقيم صفحات الإشعارات',
  'Footer navigation': 'تنقل التذييل',
  'Main navigation': 'التنقل الرئيسي',
  'Verified author': 'كاتب موثّق',
  'bold text': 'نص عريض',
  'italic text': 'نص مائل',
  'code': 'شيفرة',
  'link text': 'نص الرابط',
  'comment': 'التعليق',
  'Like comment by {name} ({count} likes)': 'الإعجاب بتعليق {name} ({count} إعجابات)',
  'Unlike comment by {name} ({count} likes)': 'إلغاء الإعجاب بتعليق {name} ({count} إعجابات)',
  'Interview Submitted': 'تم إرسال المقابلة',
  "Thank you for completing the interview. We'll review your answers and get back to you within 3-5 business days.":
    'شكراً لإكمال المقابلة. سنراجع إجاباتك ونعود إليك خلال 3 إلى 5 أيام عمل.',
  'Go back to homepage': 'العودة إلى الصفحة الرئيسية',
  'Could not prepare the interview.': 'تعذّر تجهيز المقابلة.',
  'Expected a question stream from the server': 'كان يُتوقع تدفّق أسئلة من الخادم',
  'Invalid question stream event.': 'حدث غير صالح في تدفّق الأسئلة.',
  'Missing saved IDs for this question.': 'المعرّفات المحفوظة لهذا السؤال مفقودة.',
  'Missing the interview ID for the next question.': 'معرّف المقابلة مفقود للسؤال التالي.',
  'The question belongs to a different interview.': 'هذا السؤال ينتمي إلى مقابلة أخرى.',
  'The question is incomplete.': 'السؤال غير مكتمل.',
  'The question stream ended in the middle of an event.': 'انتهى تدفّق الأسئلة في منتصف حدث.',
  'The question stream is missing.': 'تدفّق الأسئلة مفقود.',
  'The stream closed before the interview was ready.': 'أُغلق التدفّق قبل أن تصبح المقابلة جاهزة.',
  'Unexpected interview status.': 'حالة مقابلة غير متوقعة.',
  'Unexpected question stream event.': 'حدث غير متوقع في تدفّق الأسئلة.',

  // Privacy Policy body
  'Verity is a student project built for the 42 curriculum. This page explains what data the application stores, why it needs it, and how you can remove it.':
    'Verity هو مشروع طلابي مبني ضمن منهج 42. توضح هذه الصفحة البيانات التي يخزنها التطبيق، ولماذا يحتاجها، وكيف يمكنك إزالتها.',
  'Account data:': 'بيانات الحساب:',
  'username, email address, a bcrypt hash of your password, and — if you sign in with Google — your Google account ID and verified email address. You may also upload an avatar image.':
    'اسم المستخدم، وعنوان البريد الإلكتروني، وتجزئة bcrypt لكلمة المرور، وإذا سجّلت الدخول عبر Google — معرّف حسابك على Google وبريدك الإلكتروني الموثّق. يمكنك أيضاً رفع صورة شخصية.',
  'Content you create:': 'المحتوى الذي تنشئه:',
  'posts, comments, likes, friend requests, conversations, direct messages and notifications.':
    'المنشورات والتعليقات والإعجابات وطلبات الصداقة والمحادثات والرسائل المباشرة والإشعارات.',
  'Verification interview:': 'مقابلة التحقق:',
  'the field you select, the generated questions, your answers, and the pass/fail result. Answers are sent to an AI model for evaluation (see section 4).':
    'المجال الذي تختاره، والأسئلة المُولَّدة، وإجاباتك، ونتيجة النجاح أو الرسوب. تُرسل الإجابات إلى نموذج ذكاء اصطناعي للتقييم (راجع القسم 4).',
  'Security data:': 'بيانات الأمان:',
  'expiry timestamps and hashed one-time codes for password reset and account deletion, and an encrypted authenticator secret if you enable two-factor authentication. Rate limiting is applied in memory to your IP address on sign-in, registration, posting, search, chat and interview requests, and is not stored in the database.':
    'الطوابع الزمنية للانتهاء والرموز المجزّأة لمرة واحدة لإعادة تعيين كلمة المرور وحذف الحساب، وسرّ المصادقة المشفّر إذا فعّلت المصادقة الثنائية. يُطبَّق تحديد المعدّل في الذاكرة على عنوان IP الخاص بك عند تسجيل الدخول والتسجيل والنشر والبحث والمحادثة وطلبات المقابلة، ولا يُخزَّن في قاعدة البيانات.',
  'We use your data to create and secure your account, publish and display your content, deliver messages and notifications, run the verification interview, and send the emails you request (password reset, account deletion, two-factor codes). We do not sell your data, show advertising, or use third-party analytics or tracking.':
    'نستخدم بياناتك لإنشاء حسابك وتأمينه، ونشر محتواك وعرضه، وتسليم الرسائل والإشعارات، وإجراء مقابلة التحقق، وإرسال رسائل البريد الإلكتروني التي تطلبها (إعادة تعيين كلمة المرور، حذف الحساب، رموز المصادقة الثنائية). لا نبيع بياناتك، ولا نعرض إعلانات، ولا نستخدم أدوات تحليل أو تتبع من جهات خارجية.',
  "When you sign in, the server issues a short-lived access token that the frontend keeps in memory (not in local storage) and an HttpOnly refresh cookie scoped to /auth, so you stay signed in. The frontend stores your language preference in your browser's local storage. No advertising or analytics cookies are used.":
    'عند تسجيل الدخول، يُصدر الخادم رمز وصول قصير الأمد تحتفظ به الواجهة الأمامية في الذاكرة (وليس في التخزين المحلي) وملف تعريف ارتباط تحديث HttpOnly مقتصر على /auth لبقائك مسجلاً. تخزّن الواجهة الأمامية تفضيل لغتك في التخزين المحلي للمتصفح. لا تُستخدم أي ملفات تعريف ارتباط للإعلان أو التحليلات.',
  'Google OAuth:': 'مصادقة Google OAuth:',
  "if you choose Google sign-in, Google shares your basic profile and verified email with us. Google's own privacy policy applies to that exchange.":
    'إذا اخترت تسجيل الدخول عبر Google، تشارك Google معنا ملفك الشخصي الأساسي وبريدك الإلكتروني الموثّق. وتنطبق سياسة الخصوصية الخاصة بـ Google على هذا التبادل.',
  'Cloudflare Workers AI:': 'Cloudflare Workers AI:',
  "interview questions and your answers are sent to Cloudflare's AI API to grade the interview. Do not include sensitive personal information in your answers.":
    'تُرسل أسئلة المقابلة وإجاباتك إلى واجهة برمجة الذكاء الاصطناعي لـ Cloudflare لتقييم المقابلة. لا تُدرج معلومات شخصية حساسة في إجاباتك.',
  'Email delivery:': 'إرسال البريد الإلكتروني:',
  'an SMTP provider processes the address and message needed to send verification and reset codes.':
    'يعالج مزوّد SMTP العنوان والرسالة اللازمين لإرسال رموز التحقق وإعادة التعيين.',
  'Account data and content are kept until you delete your account. Account deletion is available in Settings after email verification; it removes your user row and, through database cascades, your posts, comments, likes, messages, interviews, notifications and friend requests, and deletes your uploaded avatar file. Messages already delivered to another participant may remain visible to them.':
    'يُحتفظ ببيانات الحساب والمحتوى حتى تحذف حسابك. يتوفر حذف الحساب في الإعدادات بعد التحقق عبر البريد الإلكتروني؛ إذ يزيل سجلّك في قاعدة البيانات، وبالتتابع يحذف منشوراتك وتعليقاتك وإعجاباتك ورسائلك ومقابلاتك وإشعاراتك وطلبات صداقتك، كما يحذف ملف صورتك المرفوعة. قد تبقى الرسائل التي وصلت بالفعل إلى مشارك آخر مرئية له.',
  'You can view and update your profile, change your password, manage two-factor authentication, and delete your account in Settings. For any other request concerning your data, contact the project team through the repository or during the 42 evaluation.':
    'يمكنك عرض ملفك الشخصي وتحديثه، وتغيير كلمة المرور، وإدارة المصادقة الثنائية، وحذف حسابك من الإعدادات. لأي طلب آخر يتعلق ببياناتك، تواصل مع فريق المشروع عبر المستودع أو أثناء تقييم 42.',
  'Passwords are hashed with bcrypt, sessions use signed tokens, and the application is served over HTTPS with rate limits on authentication endpoints. No system is perfectly secure; use a unique password and do not share your account.':
    'تُجزّأ كلمات المرور باستخدام bcrypt، وتستخدم الجلسات رموزاً موقّعة، ويُقدَّم التطبيق عبر HTTPS مع حدود لمعدّل الطلبات على نقاط المصادقة. لا يوجد نظام آمن تماماً؛ استخدم كلمة مرور فريدة ولا تشارك حسابك.',
  'The service is intended for students and adults and is not directed at children under 13. Do not create an account if you are under the age required by your local law.':
    'الخدمة موجّهة للطلاب والبالغين وليست موجّهة للأطفال دون سن 13 عاماً. لا تنشئ حساباً إذا كنت دون السن القانوني المطلوب في بلدك.',
  'This policy may change as the project evolves. The date at the top of this page shows the latest revision, and continued use after a change means you accept the updated policy.':
    'قد تتغير هذه السياسة مع تطوّر المشروع. يعرض التاريخ في أعلى هذه الصفحة آخر مراجعة، واستمرار استخدامك بعد أي تغيير يعني موافقتك على السياسة المحدّثة.',
  'This is a non-commercial educational project. Questions about privacy can be raised with the team through the project repository.':
    'هذا مشروع تعليمي غير تجاري. يمكن طرح الأسئلة المتعلقة بالخصوصية على الفريق عبر مستودع المشروع.',

  // Terms of Service body
  'These terms govern your use of Verity, a knowledge-sharing social network created as a student project for the 42 curriculum.':
    'تحكم هذه الشروط استخدامك لـ Verity، وهي شبكة اجتماعية لمشاركة المعرفة أُنشئت كمشروع طلابي ضمن منهج 42.',
  'By creating an account, signing in with Google, or using the service, you agree to these Terms of Service and our Privacy Policy. If you do not agree, do not use the service.':
    'بإنشاء حساب أو تسجيل الدخول عبر Google أو استخدام الخدمة، فإنك توافق على شروط الخدمة هذه وسياسة الخصوصية الخاصة بنا. إذا لم توافق، فلا تستخدم الخدمة.',
  'Verity lets users publish posts, comment, like, connect with other users, chat in real time, search content, and take an AI-assisted verification interview. It is an educational project provided free of charge, without a service-level guarantee. Features may change, break or be withdrawn, and data may be reset during development. The project is not affiliated with or endorsed by Google or Cloudflare.':
    'يتيح Verity للمستخدمين نشر المنشورات والتعليق والإعجاب والتواصل مع مستخدمين آخرين والدردشة الفورية والبحث في المحتوى وإجراء مقابلة تحقق بمساعدة الذكاء الاصطناعي. إنه مشروع تعليمي يُقدَّم مجاناً دون ضمان لمستوى الخدمة. قد تتغير الميزات أو تتعطّل أو تُسحب، وقد تُعاد تهيئة البيانات أثناء التطوير. المشروع غير تابع لـ Google أو Cloudflare ولا معتمد منهما.',
  'Provide accurate registration details and keep your credentials confidential. You are responsible for activity under your account. One person should not maintain multiple accounts to evade restrictions, and you must not impersonate another person.':
    'قدّم بيانات تسجيل دقيقة وحافظ على سرية بيانات اعتمادك. أنت مسؤول عن النشاط الذي يتم عبر حسابك. لا يجوز لشخص واحد الاحتفاظ بحسابات متعددة للتحايل على القيود، ويجب ألا تنتحل شخصية شخص آخر.',
  'You agree not to:': 'توافق على عدم القيام بما يلي:',
  'post content that is unlawful, threatening, harassing, hateful or sexually exploitative;':
    'نشر محتوى غير قانوني أو ينطوي على تهديد أو مضايقة أو كراهية أو استغلال جنسي؛',
  'spam, scrape, or automate requests in a way that degrades the service for others;':
    'إرسال رسائل مزعجة أو استخراج البيانات أو أتمتة الطلبات بطريقة تؤثر سلباً على الخدمة للآخرين؛',
  'upload malware or attempt to break authentication, authorization or rate limits;':
    'رفع برمجيات خبيثة أو محاولة اختراق المصادقة أو الصلاحيات أو حدود معدّل الطلبات؛',
  'attempt to manipulate or bypass the verification interview, including by instructing the AI evaluator;':
    'محاولة التلاعب بمقابلة التحقق أو تجاوزها، بما في ذلك توجيه مُقيّم الذكاء الاصطناعي؛',
  "infringe intellectual property or share another person's private information without consent.":
    'انتهاك حقوق الملكية الفكرية أو مشاركة المعلومات الخاصة لشخص آخر دون موافقته.',
  'You keep ownership of the content you publish. You grant the project a non-exclusive licence to store, process and display that content for the purpose of operating the service. You are responsible for having the right to share what you post. We may remove content or restrict accounts that violate these terms or applicable law.':
    'تحتفظ بملكية المحتوى الذي تنشره. وتمنح المشروع ترخيصاً غير حصري لتخزين هذا المحتوى ومعالجته وعرضه لغرض تشغيل الخدمة. أنت مسؤول عن امتلاك حق مشاركة ما تنشره. يجوز لنا إزالة المحتوى أو تقييد الحسابات التي تنتهك هذه الشروط أو القانون المعمول به.',
  'The interview is graded by an AI model and can produce incorrect results. Passing grants a "verified" badge that signals completion of the interview; it is not a professional certification or a guarantee of expertise. The badge can be removed if the interview result is found to have been obtained improperly, for example by scripting, bypassing or manipulating the interview, or by breaking the rules in section 4. Removal returns the account to read-only mode until a new interview is passed, and repeated abuse may also lead to suspension under section 8. Interview cooldowns and retake limits apply.':
    'تُقيَّم المقابلة بواسطة نموذج ذكاء اصطناعي وقد تُنتج نتائج غير دقيقة. يمنح اجتيازها شارة "موثّق" التي تشير إلى إتمام المقابلة؛ وهي ليست شهادة مهنية ولا ضماناً للخبرة. يمكن إزالة الشارة إذا تبيّن أن نتيجة المقابلة قد حُصل عليها بطريقة غير مشروعة، مثل استخدام السكربتات أو تجاوز المقابلة أو التلاعب بها أو مخالفة قواعد القسم 4. تؤدي الإزالة إلى إعادة الحساب إلى وضع القراءة فقط حتى اجتياز مقابلة جديدة، وقد يؤدي التكرار إلى تعليق الحساب بموجب القسم 8. وتُطبّق فترات الانتظار وحدود إعادة المقابلة.',
  'Google sign-in and the AI interview rely on third-party services governed by their own terms. We are not responsible for their availability or actions.':
    'يعتمد تسجيل الدخول عبر Google ومقابلة الذكاء الاصطناعي على خدمات طرف ثالث تخضع لشروطها الخاصة. لسنا مسؤولين عن توفرها أو تصرفاتها.',
  'You may delete your account at any time in Settings. We may suspend or terminate access for violations of these terms or to protect the service and its users.':
    'يمكنك حذف حسابك في أي وقت من الإعدادات. يجوز لنا تعليق الوصول أو إنهاؤه عند مخالفة هذه الشروط أو لحماية الخدمة ومستخدميها.',
  'The service is provided "as is" and "as available", without warranties of any kind, express or implied, including fitness for a particular purpose and non-infringement.':
    'تُقدَّم الخدمة "كما هي" و"حسب التوفر"، دون أي ضمانات من أي نوع، صريحة كانت أم ضمنية، بما في ذلك الملاءمة لغرض معين وعدم الانتهاك.',
  'To the maximum extent permitted by law, the project contributors are not liable for indirect, incidental or consequential damages, or for loss of data or content, arising from your use of the service. Nothing in these terms excludes liability that cannot be excluded by law.':
    'إلى أقصى حد يسمح به القانون، لا يتحمل المساهمون في المشروع أي مسؤولية عن الأضرار غير المباشرة أو العرضية أو التبعية، أو عن فقدان البيانات أو المحتوى الناتج عن استخدامك للخدمة. لا شيء في هذه الشروط يستبعد مسؤولية لا يجوز استبعادها بموجب القانون.',
  'These terms may be updated as the project evolves. The date at the top of this page shows the latest revision. Continued use after a change means you accept the updated terms.':
    'قد تُحدَّث هذه الشروط مع تطوّر المشروع. يعرض التاريخ في أعلى هذه الصفحة آخر مراجعة. ويعني استمرار استخدامك بعد أي تغيير موافقتك على الشروط المحدّثة.',
  'Questions about these terms can be raised with the team through the project repository or during the 42 evaluation.':
    'يمكن طرح الأسئلة المتعلقة بهذه الشروط على الفريق عبر مستودع المشروع أو أثناء تقييم 42.',
}

const fr: Record<string, string> = {
  // Shell
  'Feed': 'Fil',
  'Explore': 'Explorer',
  'Friends': 'Amis',
  'Messages': 'Messages',
  'Notifications': 'Notifications',
  'Settings': 'Paramètres',
  'Log out': 'Se déconnecter',
  'View Profile': 'Voir le profil',
  'Write': 'Écrire',
  'The difference': 'La différence',
  'How it works': 'Comment ça marche',
  'Our community': 'Notre communauté',
  'Privacy Policy': 'Politique de confidentialité',
  'Terms of Service': "Conditions d'utilisation",
  'Legal': 'Mentions légales',
  'Last updated: {date}': 'Dernière mise à jour : {date}',
  'Knowledge deserves better.': 'Le savoir mérite mieux.',

  // Home
  'A NETWORK BUILT ON SUBSTANCE': 'UN RÉSEAU FONDÉ SUR LE FOND',
  'Share what you': 'Partagez ce que',
  'actually know.': 'vous savez vraiment.',
  'A home for verified minds to share deep knowledge, find their peers, and turn expertise into meaningful conversation.':
    'Un lieu pour les esprits vérifiés : partager un savoir profond, trouver ses pairs et transformer son expertise en conversations qui comptent.',
  'Get Started': 'Commencer',
  'Log In': 'Se connecter',
  'Your knowledge. Verified. Not your follower count.': 'Votre savoir. Vérifié. Pas votre nombre d’abonnés.',
  'Less noise. More knowledge.': 'Moins de bruit. Plus de savoir.',
  'Verified Expertise': 'Expertise vérifiée',
  'Your knowledge speaks first. An AI-powered interview verifies the experience behind every voice.':
    'Votre savoir parle en premier. Un entretien assisté par IA vérifie l’expérience derrière chaque voix.',
  'Real Connections': 'De vraies connexions',
  'Find people who understand your field—and challenge you to see beyond it.':
    'Rencontrez des gens qui comprennent votre domaine — et vous poussent à voir plus loin.',
  'Deep Conversations': 'Conversations profondes',
  'Go past the headline. Share ideas worth reading and have discussions worth staying for.':
    'Allez au-delà du titre. Partagez des idées qui méritent d’être lues et des discussions qui méritent qu’on reste.',
  'Your expertise belongs here.': 'Votre expertise a sa place ici.',
  'THREE STEPS. A HIGHER STANDARD.': 'TROIS ÉTAPES. UN NIVEAU PLUS ÉLEVÉ.',
  'Sign Up': 'S’inscrire',
  'Create your profile. Tell us what you know and where your curiosity takes you.':
    'Créez votre profil. Dites-nous ce que vous savez et où votre curiosité vous mène.',
  'Pass the AI Interview': 'Réussir l’entretien IA',
  'A thoughtful conversation, not a checklist. Show the depth of your expertise.':
    'Une conversation réfléchie, pas une liste de contrôle. Montrez la profondeur de votre expertise.',
  'Start Posting': 'Commencer à publier',
  'Earn your verified badge and contribute to a community that values substance.':
    'Obtenez votre badge vérifié et contribuez à une communauté qui valorise le fond.',
  'In good, thoughtful company.': 'En bonne et stimulante compagnie.',
  'Finally, a place where the depth of your work matters more than the reach of your posts.':
    'Enfin un endroit où la profondeur de votre travail compte plus que la portée de vos publications.',
  'The best conversations I’ve had online started with people who actually know their craft.':
    'Les meilleures conversations que j’ai eues en ligne ont commencé avec des gens qui connaissent vraiment leur métier.',
  'I came to share what I know. I stayed for everything I didn’t.':
    'Je suis venu partager ce que je sais. Je suis resté pour tout ce que je ne savais pas.',
  'Machine Learning': 'Apprentissage automatique',
  'Systems Engineering': 'Ingénierie des systèmes',
  'Behavioral Science': 'Sciences du comportement',

  // Language switcher
  'Switch to Arabic': 'Passer à l’arabe',
  'Switch to English': 'Passer à l’anglais',
  'Switch to French': 'Passer au français',
  'Language': 'Langue',

  // Auth
  'Checking session...': 'Vérification de la session...',
  'Welcome back.': 'Bon retour.',
  'Enter your email and password to log in to your account.':
    'Saisissez votre e-mail et votre mot de passe pour vous connecter à votre compte.',
  'Email address': 'Adresse e-mail',
  'Password': 'Mot de passe',
  'Enter your password': 'Saisissez votre mot de passe',
  'Logging in…': 'Connexion…',
  'New here?': 'Nouveau ici ?',
  'Create an account': 'Créer un compte',
  'Reset Password?': 'Mot de passe oublié ?',
  'Reset': 'Réinitialiser',
  'Already have an account?': 'Vous avez déjà un compte ?',
  'Log in': 'Se connecter',
  'or': 'ou',
  'Sign in with Google': 'Se connecter avec Google',
  'YOUR COMMUNITY IS WAITING': 'VOTRE COMMUNAUTÉ VOUS ATTEND',
  'Good conversations': 'Les bonnes conversations',
  "don't end here.": 'ne s’arrêtent pas ici.',
  'Pick up where you left off. Fresh perspectives, familiar minds, and ideas worth your time.':
    'Reprenez là où vous en étiez. Des perspectives nouvelles, des visages familiers et des idées qui méritent votre temps.',
  'Create your account': 'Créez votre compte',
  'Your knowledge is the starting point.': 'Votre savoir est le point de départ.',
  'Username': 'Nom d’utilisateur',
  'Area of expertise': 'Domaine d’expertise',
  'Engineering & Technology': 'Ingénierie et technologie',
  'Product & Design': 'Produit et design',
  'Data Science & AI': 'Science des données et IA',
  'Business & Strategy': 'Business et stratégie',
  'Verify Password': 'Confirmer le mot de passe',
  'Create a strong password': 'Créez un mot de passe fort',
  'Confirm your password': 'Confirmez votre mot de passe',
  'Creating Account...': 'Création du compte...',
  'Create Account': 'Créer le compte',
  'Start with your email. Your expertise interview comes next.':
    'Commencez par votre e-mail. L’entretien d’expertise vient ensuite.',
  'By registering, you agree to our': 'En vous inscrivant, vous acceptez nos',
  'and our': 'et notre',
  'Passwords do not match.': 'Les mots de passe ne correspondent pas.',
  'Registration failed. Please try again.': 'L’inscription a échoué. Veuillez réessayer.',
  'Cannot reach the server. Is the backend running?':
    'Impossible de joindre le serveur. Le backend est-il démarré ?',
  'Login failed. Please try again.': 'La connexion a échoué. Veuillez réessayer.',
  'Cannot reach the server. Please try again in a moment.':
    'Impossible de joindre le serveur. Réessayez dans un instant.',
  '01 / YOUR NEXT CHAPTER': '01 / VOTRE PROCHAIN CHAPITRE',
  'Great minds': 'Les grands esprits',
  'deserve good': 'méritent une bonne',
  'company.': 'compagnie.',
  'Bring your experience. Find your peers. Join a network where what you know matters more than who you know.':
    'Apportez votre expérience. Trouvez vos pairs. Rejoignez un réseau où ce que vous savez compte plus que qui vous connaissez.',
  'Show your expertise in an AI interview': 'Montrez votre expertise lors d’un entretien IA',
  'Get verified. Start contributing.': 'Faites-vous vérifier. Commencez à contribuer.',

  // Password reset
  'Forgot Password': 'Mot de passe oublié',
  'Verify Your Email': 'Vérifiez votre e-mail',
  'Reset Password': 'Réinitialiser le mot de passe',
  'Enter your email address and we will send you a verification code.':
    'Saisissez votre adresse e-mail et nous vous enverrons un code de vérification.',
  'Email Address': 'Adresse e-mail',
  'Enter your email': 'Saisissez votre e-mail',
  'Sending...': 'Envoi...',
  'Send Verification Code': 'Envoyer le code de vérification',
  'Verification Code': 'Code de vérification',
  'Enter the code': 'Saisissez le code',
  'Verifying...': 'Vérification...',
  'Verify Code': 'Vérifier le code',
  'Resend Code': 'Renvoyer le code',
  'New Password': 'Nouveau mot de passe',
  'Confirm New Password': 'Confirmer le nouveau mot de passe',
  'Resetting...': 'Réinitialisation...',
  'Back to Login': 'Retour à la connexion',
  'Could not send verification code.': 'Impossible d’envoyer le code de vérification.',
  'If an account exists for this email, a code was sent.':
    'Si un compte existe pour cet e-mail, un code a été envoyé.',
  'Server unavailable. Try again later.': 'Serveur indisponible. Réessayez plus tard.',
  'Invalid or expired verification code.': 'Code de vérification invalide ou expiré.',
  'Email verified. You can now reset your password.':
    'E-mail vérifié. Vous pouvez maintenant réinitialiser votre mot de passe.',
  'Password reset failed. Try again.': 'La réinitialisation a échoué. Réessayez.',
  'Could not resend code.': 'Impossible de renvoyer le code.',
  'If an account exists for this email, a new code will arrive shortly.':
    'Si un compte existe pour cet e-mail, un nouveau code arrivera bientôt.',
  'Create a new password for your account.': 'Créez un nouveau mot de passe pour votre compte.',
  'We sent a verification code to {email}. Enter it below.':
    'Nous avons envoyé un code de vérification à {email}. Saisissez-le ci-dessous.',

  // Feed / explore / posts
  'Loading posts...': 'Chargement des publications...',
  'No posts yet.': 'Aucune publication pour l’instant.',
  'Create the first one!': 'Créez la première !',
  'No posts match "{q}".': 'Aucune publication ne correspond à « {q} ».',
  'Failed to load posts': 'Impossible de charger les publications',
  '{n} articles': '{n} articles',
  'min read': 'min de lecture',
  'Loading post...': 'Chargement de la publication...',
  'Post not found.': 'Publication introuvable.',
  'Failed to load post': 'Impossible de charger la publication',
  'Verified': 'Vérifié',
  'Verified via AI': 'Vérifié par IA',
  'Follow': 'Suivre',
  'Discussion': 'Discussion',
  '{n} comments': '{n} commentaires',
  'Sort by:': 'Trier par :',
  'Most insightful': 'Les plus instructifs',
  'Reply': 'Répondre',
  'Write a comment...': 'Écrire un commentaire...',
  'Contribute': 'Contribuer',
  'Posting as {name}': 'Publication en tant que {name}',
  'Post author': 'Auteur de la publication',
  'Like': 'J’aime',
  'Unlike': 'Je n’aime plus',
  'View comments': 'Voir les commentaires',
  'Bookmark': 'Enregistrer',
  'Remove bookmark': 'Retirer des enregistrements',

  // User posts
  'edited': 'modifié',
  'Edit': 'Modifier',
  'Delete': 'Supprimer',
  'Deleting…': 'Suppression…',
  'Deleting...': 'Suppression...',
  'Cancel': 'Annuler',
  'Save': 'Enregistrer',
  'Saving…': 'Enregistrement…',
  'Are you sure , Delete this post': 'Voulez-vous vraiment supprimer cette publication ?',
  'Could not save your changes.': 'Impossible d’enregistrer vos modifications.',
  'Could not delete the post.': 'Impossible de supprimer la publication.',
  'Loading posts': 'Chargement des publications',
  'Try again': 'Réessayer',
  'Nothing published yet.': 'Rien de publié pour l’instant.',
  'Your perspective starts here. Write your first post above and it will appear on your profile.':
    'Votre point de vue commence ici. Rédigez votre première publication ci-dessus et elle apparaîtra sur votre profil.',
  'Be the first to share something worth reading.': 'Soyez le premier à partager quelque chose qui mérite d’être lu.',
  'What do you want to say': 'Que voulez-vous dire',
  'at least {n} characters': 'au moins {n} caractères',
  'Publishing…': 'Publication…',
  'Publish': 'Publier',
  'Could not publish this post': 'Impossible de publier cette publication',
  'Could not load posts.': 'Impossible de charger les publications.',

  // Messages
  'Sign in to view messages.': 'Connectez-vous pour voir vos messages.',
  'Select a conversation': 'Sélectionnez une conversation',
  'No messages yet': 'Aucun message pour l’instant',
  'NO messages yet. Start the conversation!': 'AUCUN message pour l’instant. Lancez la conversation !',
  'Search conversations...': 'Rechercher des conversations...',
  'No conversations yet': 'Aucune conversation pour l’instant',
  'No conversation found': 'Aucune conversation trouvée',
  'Type a message...': 'Écrivez un message...',
  'Send': 'Envoyer',
  'Conversation {id}': 'Conversation {id}',

  // Misc UI + demo content
  'General': 'Général',
  'Member': 'Membre',
  'Untitled post': 'Publication sans titre',
  'Engineering': 'Ingénierie',
  'An error occurred': 'Une erreur est survenue',
  'Session Expired': 'Session expirée',
  'Post wont load': 'Impossible de charger la publication',
  'Could not load the user posts': 'Impossible de charger les publications de l’utilisateur',
  'COuld not save the change': 'Impossible d’enregistrer la modification',
  'Could not publish the post.': 'Impossible de publier la publication.',
  'Could not delete this post.': 'Impossible de supprimer cette publication.',
  'Building resilient distributed systems as scale': 'Construire des systèmes distribués résilients à l’échelle',
  'Patterns for handling failure, latency, and partition tolerance.': 'Des patrons pour gérer les pannes, la latence et les partitions réseau.',
  'Type-safe API contracts with GraphQL and TypeScript': 'Des contrats d’API typés avec GraphQL et TypeScript',
  'End-to-end type safety from schema to client.': 'Une sécurité de types de bout en bout, du schéma au client.',
  'Observability patterns for modern backends': 'Des patrons d’observabilité pour les backends modernes',
  'Logs, metrics, traces - and how to correlate them.': 'Journaux, métriques, traces — et comment les corréler.',
  '3h ago': 'il y a 3 h',
  '1d ago': 'il y a 1 j',
  '2d ago': 'il y a 2 j',

  // Notifications
  'sent you a message': 'vous a envoyé un message',
  'message': 'message',
  'System': 'Système',
  'notification': 'notification',
  'TODAY': 'AUJOURD’HUI',
  'EARLIER': 'PLUS TÔT',
  'Mark all as read': 'Tout marquer comme lu',
  'Loading notification...': 'Chargement des notifications...',
  'Retry': 'Réessayer',
  'No unread notifications': 'Aucune notification non lue',
  'No notifications yet': 'Aucune notification pour l’instant',
  'Unread . {n}': 'Non lues . {n}',
  'All': 'Toutes',
  'Could not load notifications.': 'Impossible de charger les notifications.',
  'just now': 'à l’instant',
  '{n}m ago': 'il y a {n} min',
  '{n}h ago': 'il y a {n} h',
  '{n}d ago': 'il y a {n} j',
  'Previous': 'Précédent',
  'Next': 'Suivant',
  'Showing {start}-{end} of {total}': 'Affichage {start}-{end} sur {total}',

  // Profile
  'Loading profile...': 'Chargement du profil...',
  'Your profile': 'Votre profil',
  'YOUR PUBLIC PRESENCE': 'VOTRE PRÉSENCE PUBLIQUE',
  'posts': 'publications',
  'connections': 'relations',
  'followers': 'abonnés',
  'Verified Member': 'Membre vérifié',
  'Joined October 2026': 'Inscrit en octobre 2026',
  'Edit profile': 'Modifier le profil',
  'Building thoughtful software. Interested in reliable systems, clear abstractions, and the decisions behind good engineering.':
    'Je construis des logiciels réfléchis. Intéressé par les systèmes fiables, les abstractions claires et les décisions derrière une bonne ingénierie.',
  'VERIFIED EXPERTISE': 'EXPERTISE VÉRIFIÉE',
  'Expertise': 'Expertise',
  'AI interview passed': 'Entretien IA réussi',
  'Your badge appears beside your name across posts, conversations, and connections.':
    'Votre badge apparaît à côté de votre nom dans les publications, les conversations et les relations.',
  'More than a résumé.': 'Plus qu’un CV.',
  'Let your work and your writing tell the story. Your profile grows with every useful contribution.':
    'Laissez votre travail et vos écrits raconter l’histoire. Votre profil grandit à chaque contribution utile.',

  // Settings
  'Loading...': 'Chargement...',
  'ACCOUNT /': 'COMPTE /',
  'PUBLIC PROFILE': 'PROFIL PUBLIC',
  'Manage your account, security, and preferences.': 'Gérez votre compte, votre sécurité et vos préférences.',
  'Update failed.': 'La mise à jour a échoué.',
  'server down try later': 'serveur indisponible, réessayez plus tard',
  'Username updated.': 'Nom d’utilisateur mis à jour.',
  'Password does not match': 'Le mot de passe ne correspond pas',
  'Password has beed updated': 'Le mot de passe a été mis à jour',
  'Password Update failed.': 'La mise à jour du mot de passe a échoué.',
  'Permanently delete your account? This cannot be undone.':
    'Supprimer définitivement votre compte ? Cette action est irréversible.',
  'Delete failed.': 'La suppression a échoué.',
  'server down try later.': 'serveur indisponible, réessayez plus tard.',
  'Upload Failed.': 'L’envoi a échoué.',
  'Avatar Updated.': 'Photo de profil mise à jour.',
  'Server down.': 'Serveur indisponible.',
  'Profile picture': 'Photo de profil',
  'Uploading...': 'Envoi...',
  'Upload': 'Envoyer',
  'Upload photo': 'Importer une photo',
  '3–20 characters. This is your public handle.': '3 à 20 caractères. C’est votre identifiant public.',
  'Saving...': 'Enregistrement...',
  'Changing your password logs out all other devices.':
    'Changer votre mot de passe vous déconnecte de tous les autres appareils.',
  'Current password': 'Mot de passe actuel',
  'New password (min 8 characters)': 'Nouveau mot de passe (8 caractères min.)',
  'Confirm new password': 'Confirmer le nouveau mot de passe',
  'Updating...': 'Mise à jour...',
  'Change password': 'Changer le mot de passe',
  'Delete account': 'Supprimer le compte',
  'Permanently removes your account, all posts, and pending resets. This cannot be undone.':
    'Supprime définitivement votre compte, toutes vos publications et les réinitialisations en attente. Action irréversible.',
  'Confirm with your password': 'Confirmez avec votre mot de passe',
  'Type "Delete Account" and then confirm': 'Tapez « Delete Account » puis confirmez',
  'Type "Delete Account" in the box below and then confirm to delete your account.':
    'Tapez « Delete Account » dans le champ ci-dessous puis confirmez pour supprimer votre compte.',
  'Confirm Account Deletion': 'Confirmer la suppression du compte',
  'This action is permanent and cannot be undone.': 'Cette action est définitive et irréversible.',
  'All of your profile data, posts, messages, and active sessions will be permanently erased immediately.':
    'Toutes vos données de profil, publications, messages et sessions actives seront immédiatement et définitivement supprimés.',
  'Type "Delete Account" to confirm': 'Tapez « Delete Account » pour confirmer',
  'Enter the 6-digit code from your authenticator app to authorize deletion.':
    'Saisissez le code à 6 chiffres de votre application d’authentification pour autoriser la suppression.',
  'Email verification code': 'Code de vérification par e-mail',
  'Send a 6-digit verification code to': 'Envoyer un code de vérification à 6 chiffres à',
  'Resend in': 'Renvoyer dans',
  'Resend code': 'Renvoyer le code',
  'Send code': 'Envoyer le code',
  'Enter the 6-digit code sent to your email': 'Saisissez le code à 6 chiffres envoyé à votre e-mail',
  'Verification code sent to your email.': 'Code de vérification envoyé à votre e-mail.',
  'Permanently Delete': 'Supprimer définitivement',

  // Create post
  'Title': 'Titre',
  'Enter your post title': 'Saisissez le titre de votre publication',
  'Topic': 'Sujet',
  'Content': 'Contenu',
  '+ Paragraph': '+ Paragraphe',
  '+ Heading': '+ Titre',
  '+ Quote': '+ Citation',
  'Write your paragraph': 'Écrivez votre paragraphe',
  'Heading': 'Titre',
  'Quote text...': 'Texte de la citation...',
  'Preview': 'Aperçu',
  'Back to Editor': 'Retour à l’éditeur',
  'Title is required.': 'Le titre est obligatoire.',
  'Write at least 10 characters.': 'Écrivez au moins 10 caractères.',
  'Failed to publish post': 'Impossible de publier la publication',
  'Publishing...': 'Publication...',
  'Distributed Systems': 'Systèmes distribués',
  'Software Engineering': 'Génie logiciel',
  'AI & ML': 'IA et ML',
  'Backend': 'Backend',
  'Frontend': 'Frontend',
  'DevOps': 'DevOps',
  'Security': 'Sécurité',

  // Search
  'Search knowledge, people, topic...': 'Rechercher un savoir, une personne, un sujet...',
  'e.g. maya_chen': 'ex. maya_chen',

  // OAuth Errors
  'Sign-in cancelled': 'Connexion annulée',
  'You cancelled the Google sign-in. No changes were made.': 'Vous avez annulé la connexion Google. Aucune modification n’a été effectuée.',
  'Security check failed': 'Échec de la vérification de sécurité',
  'Your sign-in session expired or was interrupted. Please start again.': 'Votre session a expiré ou a été interrompue. Veuillez recommencer.',
  'Back to login': 'Retour à la connexion',
  'Email not verified': 'E-mail non vérifié',
  "Your Google email isn't verified. Verify it with Google, then try again.": 'Votre e-mail Google n’est pas vérifié. Vérifiez-le auprès de Google, puis réessayez.',
  'Email already registered': 'E-mail déjà enregistré',
  'An account with this email already exists. Log in with your email and password instead.': 'Un compte avec cet e-mail existe déjà. Connectez-vous plutôt avec votre e-mail et votre mot de passe.',
  'Log in with password': 'Se connecter avec mot de passe',
  'Google sign-in failed': 'Échec de la connexion Google',
  "We couldn't complete the sign-in with Google. Please try again in a moment.": 'Nous n’avons pas pu finaliser la connexion avec Google. Veuillez réessayer dans un instant.',
  'Account creation failed': 'Échec de la création du compte',
  "We couldn't create your account. Please try again or register with email.": 'Nous n’avons pas pu créer votre compte. Veuillez réessayer ou vous inscrire par e-mail.',
  'Register': 'S’inscrire',
  'Something went wrong': 'Quelque chose s’est mal passé',
  'An unknown error happened during sign-in.': 'Une erreur inconnue est survenue lors de la connexion.',

  // Search & Public Profile
  'Search': 'Rechercher',
  'Results for "{q}"': 'Résultats pour « {q} »',
  'Search posts and users': 'Rechercher des publications et des utilisateurs',
  'Search posts and users...': 'Rechercher des publications et des utilisateurs...',
  'Clear search': 'Effacer la recherche',
  'Searching...': 'Recherche en cours...',
  'No results found for "{q}"': 'Aucun résultat pour « {q} »',
  'Users': 'Utilisateurs',
  'Posts': 'Publications',
  'View all results for "{q}"': 'Voir tous les résultats pour « {q} »',
  'Type a keyword, topic, or username to search Verity.': 'Saisissez un mot-clé, un sujet ou un nom d’utilisateur pour rechercher.',
  'Search categories': 'Catégories de recherche',
  'Clear filters': 'Effacer les filtres',
  'Sort by': 'Trier par',
  'Relevance': 'Pertinence',
  'Most recent': 'Plus récents',
  'Most liked': 'Plus aimés',
  'Date': 'Date',
  'Any time': 'N’importe quand',
  'Past 24 hours': 'Dernières 24 heures',
  'Past week': 'Semaine dernière',
  'Past month': 'Mois dernier',
  'All expertise': 'Toutes les expertises',
  'Has comments': 'Avec commentaires',
  'Could not complete search.': 'Impossible d’effectuer la recherche.',
  'Search query must be {max} characters or fewer.': 'La recherche ne doit pas dépasser {max} caractères.',
  'Try different keywords or clear your active filters.': 'Essayez d’autres mots-clés ou effacez les filtres actifs.',
  'See all users': 'Voir tous les utilisateurs',
  'Message': 'Message',
  'Opening...': 'Ouverture...',
  'Search results pagination': 'Pagination des résultats de recherche',
  'User not found.': 'Utilisateur introuvable.',
  'Back to feed': 'Retour au fil',
  'Joined {date}': 'Inscrit en {date}',

  // Presence
  'Online': 'En ligne',
  'Offline': 'Hors ligne',

  // Interview
  'Interview Complete': 'Entretien terminé',
  'Your AI interview has been verified successfully.': 'Votre entretien IA a été vérifié avec succès.',
  'Browse Feed': 'Parcourir le fil',
  'Create Post': 'Créer une publication',
  'Interview Not Passed': 'Entretien non validé',
  'Verification Unsuccessful': 'Vérification échouée',
  'Your AI interview did not meet the verification threshold this time. Review the areas below and try again when you are ready.':
    'Votre entretien IA n’a pas atteint le seuil de vérification cette fois-ci. Consultez les points ci-dessous et réessayez lorsque vous serez prêt.',
  'Score: {score}%': 'Score : {score}%',
  'You can retake the interview after {date}.': 'Vous pourrez repasser l’entretien après le {date}.',
  'Feedback Summary': 'Résumé des retours',
  'Retake Interview': 'Repasser l’entretien',
  'Back to Feed': 'Retour au fil',

  // 2FA
  'Two-Factor Authentication (2FA)': 'Authentification à deux facteurs (2FA)',
  'Protect your account with a 6-digit code from an authenticator app (Google Authenticator, Authy, 1Password).':
    'Protégez votre compte avec un code à 6 chiffres depuis une application d’authentification (Google Authenticator, Authy, 1Password).',
  'Enabled': 'Activée',
  'Disabled': 'Désactivée',
  'Generating QR code...': 'Génération du QR code...',
  'Enable 2FA': 'Activer la 2FA',
  '2FA QR Code': 'QR code 2FA',
  '1. Scan this QR code with your authenticator app, or enter the setup key manually:':
    '1. Scannez ce QR code avec votre application d’authentification, ou saisissez la clé manuellement :',
  'Copied': 'Copié',
  'Copy': 'Copier',
  '2. Enter the 6-digit code generated by your app below to activate 2FA.':
    '2. Saisissez le code à 6 chiffres généré par votre application ci-dessous pour activer la 2FA.',
  'Verification code': 'Code de vérification',
  'Verify & Activate': 'Vérifier et activer',
  'Disable 2FA': 'Désactiver la 2FA',
  'Confirm your current password and enter a 6-digit code from your authenticator app to disable 2FA.':
    'Confirmez votre mot de passe actuel et saisissez un code à 6 chiffres de votre application pour désactiver la 2FA.',
  'Enter a 6-digit code from your authenticator app to disable 2FA.':
    'Saisissez un code à 6 chiffres de votre application pour désactiver la 2FA.',
  '6-digit authenticator code': 'Code à 6 chiffres',
  'Disabling...': 'Désactivation...',
  'Confirm Disable': 'Confirmer la désactivation',
  'Could not start 2FA setup.': 'Impossible de démarrer la configuration 2FA.',
  'Enter the 6-digit code from your authenticator app.': 'Saisissez le code à 6 chiffres de votre application.',
  'Invalid verification code.': 'Code de vérification invalide.',
  'Invalid verification code': 'Code de vérification invalide.',
  'Two-factor authentication is already enabled': 'L’authentification à deux facteurs est déjà activée.',
  'Two-factor setup has not been started': 'La configuration de la 2FA n’a pas encore commencé.',
  '2FA session expired. Please log in again.': 'La session 2FA a expiré. Veuillez vous reconnecter.',
  'Invalid 2FA session': 'Session 2FA invalide.',
  'Two-factor authentication is not enabled': 'L’authentification à deux facteurs n’est pas activée.',
  'Current password is incorrect': 'Le mot de passe actuel est incorrect.',
  'Two-factor authentication is now enabled.': 'L’authentification à deux facteurs est maintenant activée.',
  'Could not disable 2FA.': 'Impossible de désactiver la 2FA.',
  'Two-factor authentication has been disabled.': 'L’authentification à deux facteurs a été désactivée.',
  'Two-Factor Verification': 'Vérification en deux étapes',
  'Enter the 6-digit code from your authenticator app to finish logging in.':
    'Saisissez le code à 6 chiffres de votre application pour terminer la connexion.',
  'Verify & Log In': 'Vérifier et se connecter',
  'VERIFICATION / INTERVIEW': 'VÉRIFICATION / ENTRETIEN',
  'Assessment Score': 'Score de l’évaluation',
  'How to Prepare for Your Next Attempt': 'Comment préparer votre prochaine tentative',
  'Walk through your reasoning step by step instead of jumping straight to the final answer.':
    'Expliquez votre raisonnement étape par étape au lieu d’aller directement à la réponse finale.',
  'Back up your points with concrete examples from projects or systems you have worked on.':
    'Appuyez vos arguments avec des exemples concrets issus de projets ou systèmes sur lesquels vous avez travaillé.',
  'Address trade-offs, edge cases, and failure modes when explaining your approach.':
    'Abordez les compromis, les cas limites et les scénarios de panne en expliquant votre approche.',
  'Read-Only Access': 'Accès lecture seule',
  'Your AI interview did not meet the verification threshold this time. While unverified, your account is in read-only mode—you can still browse posts, search, and manage your settings.':
    'Votre entretien IA n’a pas atteint le seuil de vérification cette fois-ci. En attendant, votre compte est en mode lecture seule — vous pouvez toujours parcourir les publications, rechercher et gérer vos paramètres.',
  'Days': 'Jours',
  'Hours': 'Heures',
  'Minutes': 'Minutes',
  'Seconds': 'Secondes',
  'Next retake unlocks in': 'Prochaine tentative disponible dans',
  'Cooldown complete — you can retake the interview now.': 'Délai écoulé — vous pouvez repasser l’entretien maintenant.',
  'Attempt #{count} · Current wait: {current}h (doubles to {next}h if failed again).':
    'Tentative n°{count} · Attente actuelle : {current}h (doublée à {next}h en cas de nouvel échec).',
  'Locked ({time})': 'Verrouillé ({time})',
  'Browse Feed (Read-Only)': 'Parcourir le fil (lecture seule)',
  'Retake locked ({time})': 'Nouvelle tentative verrouillée ({time})',
  'Retake': 'Repasser',
  'Read-Only Mode': 'Mode lecture seule',
  'Verification Ready': 'Prêt pour vérification',
  'Unlocks in {time}': 'Disponible dans {time}',
  'Cooldown complete — start now': 'Délai terminé — commencer',
  'Read-only mode: pass the verification interview to publish posts, comment, or message.':
    'Mode lecture seule : réussissez l’entretien de vérification pour publier, commenter ou envoyer des messages.',
  'View cooldown ({time})': 'Voir le délai ({time})',
  'Publishing is disabled while your account is in read-only mode.':
    'La publication est désactivée tant que votre compte est en mode lecture seule.',
  'View Status': 'Voir le statut',
  'Read-only mode: pass the verification interview to interact.':
    'Mode lecture seule : réussissez l’entretien de vérification pour interagir.',
  'Read-only mode: pass the verification interview to post or interact.':
    'Mode lecture seule : réussissez l’entretien de vérification pour publier ou interagir.',
  'Read-only mode: pass the verification interview to join the discussion.':
    'Mode lecture seule : réussissez l’entretien de vérification pour participer à la discussion.',
  'Read-only mode: pass the verification interview to send messages.':
    'Mode lecture seule : réussissez l’entretien de vérification pour envoyer des messages.',
  'Full Access Unlocked': 'Accès complet débloqué',
  'Your AI interview has been verified successfully. Your account now has full access across the platform.':
    'Votre entretien IA a été vérifié avec succès. Votre compte dispose désormais d’un accès complet à la plateforme.',
  'What You Can Do Now': 'Ce que vous pouvez faire maintenant',
  'Publish posts, share insights, and contribute to discussions in your field.':
    'Publiez des articles, partagez des idées et contribuez aux discussions dans votre domaine.',
  'Comment, react, and connect directly with other verified experts.':
    'Commentez, réagissez et connectez-vous directement avec d’autres experts vérifiés.',
  'Send direct messages and build your professional network.':
    'Envoyez des messages directs et développez votre réseau professionnel.',
  'Show password': 'Afficher le mot de passe',
  'Hide password': 'Masquer le mot de passe',

  // Friends / Public Profile
  'User not found': 'Utilisateur introuvable',
  'Connected': 'Connecté',
  'Request sent': 'Demande envoyée',
  'Review their request': 'Examiner leur demande',
  'Add friend': 'Ajouter un ami',
  'Could not send request': 'Impossible d’envoyer la demande',
  'Share profile link': 'Partager le lien du profil',
  'Share profile': 'Partager le profil',
  'Link copied': 'Lien copié',

  // Connections / Friends Page
  'YOUR NETWORK': 'VOTRE RÉSEAU',
  'Connections': 'Connexions',
  'Connection requests': 'Demandes de connexion',
  'Manage and engage with your network.': 'Gérez votre réseau et échangez avec lui.',
  'A new perspective starts with a connection. Choose who joins your network.':
    'Une nouvelle perspective commence par une connexion. Choisissez qui rejoint votre réseau.',
  'Connection views': 'Vues des connexions',
  'My connections': 'Mes connexions',
  'Requests': 'Demandes',
  '{count} connection': '{count} connexion',
  '{count} connections': '{count} connexions',
  '{count} pending request': '{count} demande en attente',
  '{count} pending requests': '{count} demandes en attente',
  'Newest first': 'Plus récentes d’abord',
  'Oldest first': 'Plus anciennes d’abord',
  'No connections yet.': 'Aucune connexion pour le moment.',
  'No pending requests.': 'Aucune demande en attente.',
  'Sent requests ({count})': 'Demandes envoyées ({count})',
  'Pending response': 'En attente de réponse',
  "Showing {count} request · People aren't notified when you decline their request.":
    'Affichage de {count} demande · Les personnes ne sont pas averties lorsque vous refusez leur demande.',
  "Showing {count} requests · People aren't notified when you decline their request.":
    'Affichage de {count} demandes · Les personnes ne sont pas averties lorsque vous refusez leur demande.',
  'Received {time}': 'Reçue {time}',
  'Connected {date}': 'Connecté le {date}',
  '{count} mutual connection': '{count} connexion en commun',
  '{count} mutual connections': '{count} connexions en commun',
  'Decline': 'Refuser',
  'Accept': 'Accepter',
  'Remove': 'Retirer',
  'Profile': 'Profil',
  'Could not load sent requests, Refresh to try again.':
    'Impossible de charger les demandes envoyées, actualisez pour réessayer.',
  'Could not load your account': 'Impossible de charger votre compte',
  'Could not accept the request. Please try again.':
    'Impossible d’accepter la demande. Veuillez réessayer.',
  'Could not decline the request. Please try again.':
    'Impossible de refuser la demande. Veuillez réessayer.',
  'Request accepted, Refresh to see your updated connections.':
    'Demande acceptée, actualisez pour voir vos connexions mises à jour.',
  'Could not remove friend. Please try again.':
    'Impossible de retirer cet ami. Veuillez réessayer.',
  'Could not cancel the request. Please try again.':
    'Impossible d’annuler la demande. Veuillez réessayer.',

  // 404 Not Found
  'Error 404': 'Erreur 404',
  'Page not found': 'Page introuvable',
  'The page you are looking for does not exist or may have been moved.':
    'La page que vous recherchez n’existe pas ou a peut-être été déplacée.',
  'Post not found': 'Publication introuvable',
  'The post you are looking for does not exist or may have been deleted.':
    'La publication que vous recherchez n’existe pas ou a peut-être été supprimée.',
  'Profile not found': 'Profil introuvable',
  'The profile you are looking for does not exist or may have been removed.':
    'Le profil que vous recherchez n’existe pas ou a peut-être été supprimé.',
  'Go to Feed': 'Aller au fil',
  'Go Back': 'Retour',

  // Missing UI, API Keys, Feed, Explore, Chat & Theme strings
  'Open navigation menu': 'Ouvrir le menu de navigation',
  'Close navigation menu': 'Fermer le menu de navigation',
  'Toggle navigation menu': 'Basculer le menu de navigation',
  'Switch to dark mode': 'Passer en mode sombre',
  'Switch to light mode': 'Passer en mode clair',
  'All Topics': 'Tous les sujets',
  'Curated weekly': 'Sélection hebdomadaire',
  'Follow your curiosity.': 'Suivez votre curiosité.',
  'Ideas worth your attention': 'Des idées qui méritent votre attention',
  'Load more': 'Charger plus',
  'No posts yet. Create the first one!': 'Aucune publication pour le moment. Créez la première !',
  'Share an insight, question, or reflection...': 'Partagez une idée, une question ou une réflexion...',
  "You're all caught up.": 'Vous êtes à jour.',
  'Connect': 'Se connecter',
  'Could not load friendship status': 'Impossible de charger le statut d’amitié',
  'Are you sure you want to delete this post?': 'Voulez-vous vraiment supprimer cette publication ?',
  'Back to conversations': 'Retour aux conversations',
  'Someone': 'Quelqu’un',
  'Connection lost. Reconnecting... Messages cannot be sent until the connection is back.':
    'Connexion perdue. Reconnexion... Les messages ne peuvent pas être envoyés avant le rétablissement de la connexion.',
  'Message could not be sent.': 'Le message n’a pas pu être envoyé.',
  'No response from the server. Message not sent.': 'Aucune réponse du serveur. Message non envoyé.',
  "You're offline. Message not sent.": 'Vous êtes hors ligne. Message non envoyé.',
  'Not delivered': 'Non distribué',
  '{name} is typing': '{name} est en train d’écrire',
  '{names} are typing': '{names} sont en train d’écrire',
  'Bio': 'Biographie',
  'Bio updated.': 'Biographie mise à jour.',
  'Tell others a bit about yourself...': 'Parlez un peu de vous aux autres...',
  'Up to 300 characters. Shown on your public profile.': 'Jusqu’à 300 caractères. Affiché sur votre profil public.',
  'Delete Account': 'Supprimer le compte',
  'Public API Keys': 'Clés API publiques',
  'API Docs': 'Documentation API',
  'Authenticate requests to /api/v1/posts using the X-API-Key header.':
    'Authentifiez les requêtes vers /api/v1/posts à l’aide de l’en-tête X-API-Key.',
  'Key name (e.g. CLI script)': 'Nom de la clé (ex. script CLI)',
  '7 days': '7 jours',
  '30 days': '30 jours',
  '90 days': '90 jours',
  '365 days': '365 jours',
  'No expiration': 'Aucune expiration',
  'Create key': 'Créer une clé',
  'Creating...': 'Création...',
  'Loading API keys...': 'Chargement des clés API...',
  'No API keys yet.': 'Aucune clé API pour le moment.',
  'Created': 'Créée le',
  'Last used': 'Dernière utilisation',
  'Expires': 'Expire le',
  'Revoke': 'Révoquer',
  'Revoking...': 'Révocation...',
  'Dismiss': 'Fermer',
  'Key created — copy it now, it will not be shown again.':
    'Clé créée — copiez-la maintenant, elle ne sera plus affichée.',
  'API key name cannot be blank.': 'Le nom de la clé API ne peut pas être vide.',
  'API key revoked.': 'Clé API révoquée.',
  'Failed to load API keys.': 'Échec du chargement des clés API.',
  'Could not create API key.': 'Impossible de créer la clé API.',
  'Could not revoke API key.': 'Impossible de révoquer la clé API.',
  'Copy failed. Please copy the key manually.': 'Échec de la copie. Veuillez copier la clé manuellement.',

  // Post, Discussion, Interview & API Errors
  'Invalid post ID.': 'Identifiant de publication invalide.',
  'Failed to save post': 'Échec de l’enregistrement de la publication',
  'Write at least {n} characters.': 'Écrivez au moins {n} caractères.',
  'Post must be {n} characters or fewer.': 'La publication doit contenir au maximum {n} caractères.',
  'Discard unsaved changes?': 'Ignorer les modifications non enregistrées ?',
  'Something went wrong. Please try again.': 'Une erreur est survenue. Veuillez réessayer.',
  'Could not update the like.': 'Impossible de mettre à jour la mention J’aime.',
  'Could not delete this comment.': 'Impossible de supprimer ce commentaire.',
  'Failed to start interview': 'Échec du démarrage de l’entretien',
  'Failed to save answer': 'Échec de l’enregistrement de la réponse',
  'Request failed': 'Échec de la requête',
  'Could not load the user posts.': 'Impossible de charger les publications de l’utilisateur.',
  'Could not save the changes.': 'Impossible d’enregistrer les modifications.',
  'Failed to fetch current user ({status})': 'Échec du chargement de l’utilisateur actuel ({status})',
  'Failed to fetch connections ({status})': 'Échec du chargement des connexions ({status})',
  'Failed to fetch incoming requests ({status})': 'Échec du chargement des demandes reçues ({status})',
  'Could not accept friend request ({status})': 'Impossible d’accepter la demande d’ami ({status})',
  'Could not decline friend request ({status})': 'Impossible de refuser la demande d’ami ({status})',
  'Could not send friend request ({status})': 'Impossible d’envoyer la demande d’ami ({status})',
  'Could not remove friend ({status})': 'Impossible de retirer cet ami ({status})',
  'Could not load sent requests ({status})': 'Impossible de charger les demandes envoyées ({status})',
  'Could not cancel friend request ({status})': 'Impossible d’annuler la demande d’ami ({status})',
  'Could not load that profile ({status})': 'Impossible de charger ce profil ({status})',

  // Backend Auth & Account Errors
  'Not authenticated': 'Non authentifié',
  'Invalid or expired token': 'Jeton invalide ou expiré',
  'User no longer exists': 'L’utilisateur n’existe plus',
  'Session revoked': 'Session révoquée',
  'Too many failed 2FA attempts. Please try again later.':
    'Trop de tentatives 2FA échouées. Veuillez réessayer plus tard.',
  'Invalid': 'Invalide',
  'Password too long': 'Mot de passe trop long',
  'Password is too long': 'Mot de passe trop long',
  'Invalid email or password': 'E-mail ou mot de passe invalide',
  'No refresh token': 'Aucun jeton de rafraîchissement',
  'Invalid refresh token': 'Jeton de rafraîchissement invalide',
  'Email or username Already in Use.': 'E-mail ou nom d’utilisateur déjà utilisé.',
  'Two-factor authentication is enabled. Use your 6-digit authenticator code instead.':
    'L’authentification à deux facteurs est activée. Utilisez plutôt votre code à 6 chiffres.',
  'Please wait before requesting another verification code.':
    'Veuillez patienter avant de demander un autre code de vérification.',
  "Couldn't generate verification code": 'Impossible de générer le code de vérification',
  'Type "Delete Account" and confirm': 'Tapez « Delete Account » et confirmez',
  'Invalid or expired verification code': 'Code de vérification invalide ou expiré',
  'Verification code has expired. Request a new code.':
    'Le code de vérification a expiré. Demandez un nouveau code.',
  "Couldn't delete account": 'Impossible de supprimer le compte',
  'Username already taken': 'Nom d’utilisateur déjà pris',
  'Could not update bio': 'Impossible de mettre à jour la biographie',
  'Bio contains invalid control characters': 'La biographie contient des caractères de contrôle invalides',
  'Bio must be at most 300 characters': 'La biographie doit contenir au maximum 300 caractères',
  'Invalid Password': 'Mot de passe invalide',
  'Invalid image file': 'Fichier image invalide',
  "File type isn't allowed": 'Ce type de fichier n’est pas autorisé',
  "File isn't allowed": 'Ce fichier n’est pas autorisé',
  'File exceeds 5 MB': 'Le fichier dépasse 5 Mo',
  'Could not save avatar': 'Impossible d’enregistrer l’avatar',

  // Pydantic Validation Errors
  'Field required': 'Ce champ est obligatoire',
  'String should have at least {n} characters': 'Le texte doit contenir au moins {n} caractères',
  'String should have at most {n} characters': 'Le texte doit contenir au maximum {n} caractères',
  'Please enter a valid email address.': 'Veuillez saisir une adresse e-mail valide.',
  'Username may only contain letters, numbers, underscores, and hyphens.':
    'Le nom d’utilisateur ne peut contenir que des lettres, des chiffres, des tirets bas et des tirets.',
  'Invalid format.': 'Format invalide.',
  'Input should be a valid string': 'L’entrée doit être une chaîne de caractères valide',
  'Input should be a valid integer': 'L’entrée doit être un entier valide',
  'Input should be greater than 0': 'La valeur doit être supérieure à 0',
  // Notifications
  'liked your post': 'a aimé votre publication',
  'commented on your post': 'a commenté votre publication',
  'replied to your comment': 'a répondu à votre commentaire',
  'edited a comment on your post': 'a modifié un commentaire sur votre publication',
  'edited a reply to your comment': 'a modifié une réponse à votre commentaire',
  'deleted a comment on your post': 'a supprimé un commentaire sur votre publication',
  'deleted a reply to your comment': 'a supprimé une réponse à votre commentaire',
  'liked your comment': 'a aimé votre commentaire',
  'created a new post': 'a publié un nouvel article',
  'updated a post': 'a mis à jour une publication',
  'deleted a post': 'a supprimé une publication',
  'sent you a friend request': 'vous a envoyé une demande d’ami',
  'accepted your friend request': 'a accepté votre demande d’ami',
  'declined your friend request': 'a refusé votre demande d’ami',
  'canceled their friend request': 'a annulé sa demande d’ami',
  'removed you from their friends': 'vous a retiré de ses amis',
  // Interview
  'AI Expertise Interview': 'Entretien d’expertise IA',
  'Loading interview...': 'Chargement de l’entretien...',
  'You will be asked 3 tailored questions based on your area of expertise. Answer each question to continue.':
    '3 questions personnalisées vous seront posées selon votre domaine d’expertise. Répondez à chaque question pour continuer.',
  'Your answer': 'Votre réponse',
  'Type your answer here': 'Saisissez votre réponse ici',
  'Start Interview': 'Démarrer l’entretien',
  'Generating question...': 'Génération de la question...',
  'Retry question': 'Réessayer la question',
  'Submit Answer': 'Envoyer la réponse',
  'Finish Interview': 'Terminer l’entretien',
  'Submit Interview': 'Soumettre l’entretien',
  'Interview complete.': 'Entretien terminé.',
  'Practice complete': 'Entraînement terminé',
  'AI evaluation: passed.': 'Évaluation IA : réussie.',
  'AI evaluation: not passed.': 'Évaluation IA : non réussie.',
  'Your answers are saved. The AI grade is unavailable.': 'Vos réponses sont enregistrées. La note de l’IA est indisponible.',
  'Could not refresh your account. Please try again.': 'Impossible d’actualiser votre compte. Veuillez réessayer.',
  'Opening feed...': 'Ouverture du fil...',
  'Continue to feed': 'Continuer vers le fil',
  'Interview - Question {current} of {total}': 'Entretien - Question {current} sur {total}',
  'Too many requests. Please try again shortly.': 'Trop de requêtes. Veuillez réessayer dans un instant.',
  'Could not save your answer.': 'Impossible d’enregistrer votre réponse.',
  // Comments & Post Editor
  '{count} comments': '{count} commentaires',
  'No comments yet. Start the discussion.': 'Aucun commentaire pour le moment. Lancez la discussion.',
  'Posting...': 'Publication...',
  'Post reply': 'Publier la réponse',
  'Write a comment': 'Écrire un commentaire',
  'Edit comment': 'Modifier le commentaire',
  'Edit your comment...': 'Modifiez votre commentaire...',
  'Reply to {name}...': 'Répondre à {name}...',
  'Reply to {name}': 'Répondre à {name}',
  'Share your perspective, operational failure modes, or trade-offs...':
    'Partagez votre point de vue, vos retours d’expérience ou vos compromis...',
  'Comment by {name}': 'Commentaire de {name}',
  'Author': 'Auteur',
  'Replying to': 'En réponse à',
  'More options': 'Plus d’options',
  'Confirm delete': 'Confirmer la suppression',
  'Show {count} reply': 'Afficher {count} réponse',
  'Show {count} replies': 'Afficher {count} réponses',
  'Hide {count} reply': 'Masquer {count} réponse',
  'Hide {count} replies': 'Masquer {count} réponses',
  'Show {count} more reply': 'Afficher {count} réponse supplémentaire',
  'Show {count} more replies': 'Afficher {count} réponses supplémentaires',
  'Formatting options': 'Options de mise en forme',
  'Bold': 'Gras',
  'Italic': 'Italique',
  'Insert link': 'Insérer un lien',
  'Code': 'Code',
  'Inline code': 'Code en ligne',
  'Add heading': 'Ajouter un titre',
  'Blockquote': 'Citation',
  'Add quote': 'Ajouter une citation',
  'Paragraph': 'Paragraphe',
  'Add paragraph': 'Ajouter un paragraphe',
  'Give your idea a title...': 'Donnez un titre à votre idée...',
  'Share an insight, challenge an assumption, or explain something only experience could teach you...':
    'Partagez une idée, remettez en question une hypothèse ou expliquez ce que seule l’expérience enseigne...',
  'Continue writing...': 'Continuez à écrire...',
  'Section heading...': 'Titre de section...',
  'Remove block': 'Supprimer le bloc',
  'Back to editor': 'Retour à l’éditeur',
  'Draft': 'Brouillon',
  'Verified Expert': 'Expert vérifié',
  'Anonymous': 'Anonyme',
  'Revoke API key "{name}"?': 'Révoquer la clé API « {name} » ?',
  "You don't have permission to edit this post.": 'Vous n’avez pas l’autorisation de modifier cette publication.',
  'View post': 'Voir la publication',
  '3–20 characters: letters, numbers, underscores, or hyphens.': '3 à 20 caractères : lettres, chiffres, tirets bas ou tirets.',
  'Last updated: 8 December 2026': 'Dernière mise à jour : 8 décembre 2026',
  '1. Data we collect': '1. Données que nous collectons',
  '2. How we use your data': '2. Utilisation de vos données',
  '3. Cookies and local storage': '3. Cookies et stockage local',
  '4. Third-party services': '4. Services tiers',
  '5. Retention and deletion': '5. Conservation et suppression',
  '6. Your choices and rights': '6. Vos choix et vos droits',
  '7. Security': '7. Sécurité',
  '8. Children': '8. Mineurs',
  '9. Changes to this policy': '9. Modifications de cette politique',
  '10. Contact': '10. Contact',
  '1. Acceptance': '1. Acceptation',
  '2. The service': '2. Le service',
  '3. Your account': '3. Votre compte',
  '4. Acceptable use': '4. Utilisation acceptable',
  '5. Your content': '5. Votre contenu',
  '6. Verification interview and badge': '6. Entretien de vérification et badge',
  '7. Third-party services': '7. Services tiers',
  '8. Termination': '8. Résiliation',
  '9. Disclaimers': '9. Avertissements',
  '10. Limitation of liability': '10. Limitation de responsabilité',
  '11. Changes': '11. Modifications',
  '12. Contact': '12. Contact',

  // Additional UI, editor, discussion, interview & legal strings
  'Save changes': 'Enregistrer les modifications',
  'Newest': 'Plus récents',
  'Oldest': 'Plus anciens',
  'Author first': "Auteur d'abord",
  'Avatar for {name}': 'Avatar de {name}',
  'Back': 'Retour',
  'Guest': 'Invité',
  'Pagination': 'Pagination',
  'Notifications pagination': 'Pagination des notifications',
  'Footer navigation': 'Navigation du pied de page',
  'Main navigation': 'Navigation principale',
  'Verified author': 'Auteur vérifié',
  'bold text': 'texte en gras',
  'italic text': 'texte en italique',
  'code': 'code',
  'link text': 'texte du lien',
  'comment': 'commentaire',
  'Like comment by {name} ({count} likes)': 'Aimer le commentaire de {name} ({count} mentions J’aime)',
  'Unlike comment by {name} ({count} likes)': 'Retirer le J’aime du commentaire de {name} ({count} mentions J’aime)',
  'Interview Submitted': 'Entretien envoyé',
  "Thank you for completing the interview. We'll review your answers and get back to you within 3-5 business days.":
    'Merci d’avoir terminé l’entretien. Nous examinerons vos réponses et reviendrons vers vous sous 3 à 5 jours ouvrés.',
  'Go back to homepage': 'Retourner à l’accueil',
  'Could not prepare the interview.': 'Impossible de préparer l’entretien.',
  'Expected a question stream from the server': 'Un flux de questions était attendu depuis le serveur',
  'Invalid question stream event.': 'Événement invalide dans le flux de questions.',
  'Missing saved IDs for this question.': 'Identifiants enregistrés manquants pour cette question.',
  'Missing the interview ID for the next question.': 'Identifiant d’entretien manquant pour la question suivante.',
  'The question belongs to a different interview.': 'Cette question appartient à un autre entretien.',
  'The question is incomplete.': 'La question est incomplète.',
  'The question stream ended in the middle of an event.': 'Le flux de questions s’est interrompu au milieu d’un événement.',
  'The question stream is missing.': 'Le flux de questions est manquant.',
  'The stream closed before the interview was ready.': 'Le flux s’est fermé avant que l’entretien ne soit prêt.',
  'Unexpected interview status.': 'Statut d’entretien inattendu.',
  'Unexpected question stream event.': 'Événement inattendu dans le flux de questions.',

  // Privacy Policy body
  'Verity is a student project built for the 42 curriculum. This page explains what data the application stores, why it needs it, and how you can remove it.':
    'Verity est un projet étudiant réalisé dans le cadre du cursus 42. Cette page explique quelles données l’application stocke, pourquoi elle en a besoin et comment vous pouvez les supprimer.',
  'Account data:': 'Données de compte :',
  'username, email address, a bcrypt hash of your password, and — if you sign in with Google — your Google account ID and verified email address. You may also upload an avatar image.':
    'nom d’utilisateur, adresse e-mail, hachage bcrypt de votre mot de passe et — si vous vous connectez avec Google — votre identifiant de compte Google et votre adresse e-mail vérifiée. Vous pouvez également importer une image d’avatar.',
  'Content you create:': 'Contenu que vous créez :',
  'posts, comments, likes, friend requests, conversations, direct messages and notifications.':
    'publications, commentaires, mentions J’aime, demandes d’ami, conversations, messages privés et notifications.',
  'Verification interview:': 'Entretien de vérification :',
  'the field you select, the generated questions, your answers, and the pass/fail result. Answers are sent to an AI model for evaluation (see section 4).':
    'le domaine que vous sélectionnez, les questions générées, vos réponses et le résultat de réussite ou d’échec. Les réponses sont envoyées à un modèle d’IA pour évaluation (voir section 4).',
  'Security data:': 'Données de sécurité :',
  'expiry timestamps and hashed one-time codes for password reset and account deletion, and an encrypted authenticator secret if you enable two-factor authentication. Rate limiting is applied in memory to your IP address on sign-in, registration, posting, search, chat and interview requests, and is not stored in the database.':
    'horodatages d’expiration et codes à usage unique hachés pour la réinitialisation du mot de passe et la suppression du compte, ainsi qu’un secret d’authentification chiffré si vous activez l’authentification à deux facteurs. La limitation de débit est appliquée en mémoire sur votre adresse IP lors de la connexion, l’inscription, la publication, la recherche, la messagerie et les demandes d’entretien, et n’est pas stockée dans la base de données.',
  'We use your data to create and secure your account, publish and display your content, deliver messages and notifications, run the verification interview, and send the emails you request (password reset, account deletion, two-factor codes). We do not sell your data, show advertising, or use third-party analytics or tracking.':
    'Nous utilisons vos données pour créer et sécuriser votre compte, publier et afficher votre contenu, acheminer les messages et notifications, mener l’entretien de vérification et envoyer les e-mails que vous demandez (réinitialisation du mot de passe, suppression du compte, codes à deux facteurs). Nous ne vendons pas vos données, n’affichons aucune publicité et n’utilisons aucun outil d’analyse ou de suivi tiers.',
  "When you sign in, the server issues a short-lived access token that the frontend keeps in memory (not in local storage) and an HttpOnly refresh cookie scoped to /auth, so you stay signed in. The frontend stores your language preference in your browser's local storage. No advertising or analytics cookies are used.":
    'Lorsque vous vous connectez, le serveur émet un jeton d’accès de courte durée que l’interface conserve en mémoire (et non dans le stockage local) ainsi qu’un cookie de rafraîchissement HttpOnly limité à /auth pour maintenir votre session. L’interface stocke votre préférence de langue dans le stockage local de votre navigateur. Aucun cookie publicitaire ou analytique n’est utilisé.',
  'Google OAuth:': 'Google OAuth :',
  "if you choose Google sign-in, Google shares your basic profile and verified email with us. Google's own privacy policy applies to that exchange.":
    'si vous choisissez la connexion avec Google, Google nous transmet votre profil de base et votre adresse e-mail vérifiée. La politique de confidentialité de Google s’applique à cet échange.',
  'Cloudflare Workers AI:': 'Cloudflare Workers AI :',
  "interview questions and your answers are sent to Cloudflare's AI API to grade the interview. Do not include sensitive personal information in your answers.":
    'les questions d’entretien et vos réponses sont envoyées à l’API d’IA de Cloudflare pour noter l’entretien. N’incluez pas d’informations personnelles sensibles dans vos réponses.',
  'Email delivery:': 'Envoi d’e-mails :',
  'an SMTP provider processes the address and message needed to send verification and reset codes.':
    'un fournisseur SMTP traite l’adresse et le message nécessaires à l’envoi des codes de vérification et de réinitialisation.',
  'Account data and content are kept until you delete your account. Account deletion is available in Settings after email verification; it removes your user row and, through database cascades, your posts, comments, likes, messages, interviews, notifications and friend requests, and deletes your uploaded avatar file. Messages already delivered to another participant may remain visible to them.':
    'Les données de compte et le contenu sont conservés jusqu’à la suppression de votre compte. La suppression du compte est disponible dans les Paramètres après vérification par e-mail ; elle supprime votre entrée utilisateur et, en cascade dans la base de données, vos publications, commentaires, mentions J’aime, messages, entretiens, notifications et demandes d’ami, ainsi que votre fichier d’avatar importé. Les messages déjà remis à un autre participant peuvent rester visibles pour celui-ci.',
  'You can view and update your profile, change your password, manage two-factor authentication, and delete your account in Settings. For any other request concerning your data, contact the project team through the repository or during the 42 evaluation.':
    'Vous pouvez consulter et mettre à jour votre profil, changer votre mot de passe, gérer l’authentification à deux facteurs et supprimer votre compte dans les Paramètres. Pour toute autre demande concernant vos données, contactez l’équipe du projet via le dépôt ou lors de l’évaluation 42.',
  'Passwords are hashed with bcrypt, sessions use signed tokens, and the application is served over HTTPS with rate limits on authentication endpoints. No system is perfectly secure; use a unique password and do not share your account.':
    'Les mots de passe sont hachés avec bcrypt, les sessions utilisent des jetons signés et l’application est servie en HTTPS avec des limites de débit sur les points d’authentification. Aucun système n’est parfaitement sécurisé ; utilisez un mot de passe unique et ne partagez pas votre compte.',
  'The service is intended for students and adults and is not directed at children under 13. Do not create an account if you are under the age required by your local law.':
    'Le service s’adresse aux étudiants et aux adultes et ne vise pas les enfants de moins de 13 ans. Ne créez pas de compte si vous n’avez pas l’âge requis par votre législation locale.',
  'This policy may change as the project evolves. The date at the top of this page shows the latest revision, and continued use after a change means you accept the updated policy.':
    'Cette politique peut évoluer avec le projet. La date en haut de cette page indique la dernière révision, et la poursuite de l’utilisation après une modification vaut acceptation de la politique mise à jour.',
  'This is a non-commercial educational project. Questions about privacy can be raised with the team through the project repository.':
    'Il s’agit d’un projet éducatif non commercial. Les questions relatives à la confidentialité peuvent être adressées à l’équipe via le dépôt du projet.',

  // Terms of Service body
  'These terms govern your use of Verity, a knowledge-sharing social network created as a student project for the 42 curriculum.':
    'Les présentes conditions régissent votre utilisation de Verity, un réseau social de partage de connaissances créé en tant que projet étudiant pour le cursus 42.',
  'By creating an account, signing in with Google, or using the service, you agree to these Terms of Service and our Privacy Policy. If you do not agree, do not use the service.':
    'En créant un compte, en vous connectant avec Google ou en utilisant le service, vous acceptez les présentes Conditions d’utilisation ainsi que notre Politique de confidentialité. Si vous ne les acceptez pas, n’utilisez pas le service.',
  'Verity lets users publish posts, comment, like, connect with other users, chat in real time, search content, and take an AI-assisted verification interview. It is an educational project provided free of charge, without a service-level guarantee. Features may change, break or be withdrawn, and data may be reset during development. The project is not affiliated with or endorsed by Google or Cloudflare.':
    'Verity permet aux utilisateurs de publier des articles, commenter, aimer, se connecter avec d’autres utilisateurs, discuter en temps réel, rechercher du contenu et passer un entretien de vérification assisté par IA. Il s’agit d’un projet éducatif fourni gratuitement, sans garantie de niveau de service. Les fonctionnalités peuvent changer, cesser de fonctionner ou être retirées, et les données peuvent être réinitialisées pendant le développement. Le projet n’est ni affilié ni approuvé par Google ou Cloudflare.',
  'Provide accurate registration details and keep your credentials confidential. You are responsible for activity under your account. One person should not maintain multiple accounts to evade restrictions, and you must not impersonate another person.':
    'Fournissez des informations d’inscription exactes et gardez vos identifiants confidentiels. Vous êtes responsable de l’activité réalisée sous votre compte. Une même personne ne doit pas détenir plusieurs comptes pour contourner des restrictions, et vous ne devez pas usurper l’identité d’autrui.',
  'You agree not to:': 'Vous vous engagez à ne pas :',
  'post content that is unlawful, threatening, harassing, hateful or sexually exploitative;':
    'publier du contenu illégal, menaçant, harcelant, haineux ou à caractère d’exploitation sexuelle ;',
  'spam, scrape, or automate requests in a way that degrades the service for others;':
    'envoyer du spam, extraire automatiquement des données ou automatiser des requêtes d’une manière qui dégrade le service pour les autres ;',
  'upload malware or attempt to break authentication, authorization or rate limits;':
    'téléverser des logiciels malveillants ou tenter de contourner l’authentification, les autorisations ou les limites de débit ;',
  'attempt to manipulate or bypass the verification interview, including by instructing the AI evaluator;':
    'tenter de manipuler ou de contourner l’entretien de vérification, y compris en donnant des instructions à l’évaluateur IA ;',
  "infringe intellectual property or share another person's private information without consent.":
    'porter atteinte à la propriété intellectuelle ou partager les informations privées d’autrui sans consentement.',
  'You keep ownership of the content you publish. You grant the project a non-exclusive licence to store, process and display that content for the purpose of operating the service. You are responsible for having the right to share what you post. We may remove content or restrict accounts that violate these terms or applicable law.':
    'Vous conservez la propriété du contenu que vous publiez. Vous accordez au projet une licence non exclusive pour stocker, traiter et afficher ce contenu afin de faire fonctionner le service. Vous êtes responsable de disposer des droits nécessaires pour partager ce que vous publiez. Nous pouvons supprimer du contenu ou restreindre les comptes qui enfreignent ces conditions ou la loi applicable.',
  'The interview is graded by an AI model and can produce incorrect results. Passing grants a "verified" badge that signals completion of the interview; it is not a professional certification or a guarantee of expertise. The badge can be removed if the interview result is found to have been obtained improperly, for example by scripting, bypassing or manipulating the interview, or by breaking the rules in section 4. Removal returns the account to read-only mode until a new interview is passed, and repeated abuse may also lead to suspension under section 8. Interview cooldowns and retake limits apply.':
    'L’entretien est évalué par un modèle d’IA et peut produire des résultats inexacts. Sa réussite attribue un badge « vérifié » indiquant que l’entretien a été complété ; il ne s’agit ni d’une certification professionnelle ni d’une garantie d’expertise. Le badge peut être retiré s’il s’avère que le résultat a été obtenu de manière abusive, par exemple par script, contournement ou manipulation de l’entretien, ou en enfreignant les règles de la section 4. Ce retrait remet le compte en mode lecture seule jusqu’à la réussite d’un nouvel entretien, et les abus répétés peuvent également entraîner une suspension en vertu de la section 8. Des délais d’attente et limites de tentative s’appliquent.',
  'Google sign-in and the AI interview rely on third-party services governed by their own terms. We are not responsible for their availability or actions.':
    'La connexion avec Google et l’entretien IA reposent sur des services tiers régis par leurs propres conditions. Nous ne sommes pas responsables de leur disponibilité ni de leurs actions.',
  'You may delete your account at any time in Settings. We may suspend or terminate access for violations of these terms or to protect the service and its users.':
    'Vous pouvez supprimer votre compte à tout moment dans les Paramètres. Nous pouvons suspendre ou résilier l’accès en cas de violation de ces conditions ou pour protéger le service et ses utilisateurs.',
  'The service is provided "as is" and "as available", without warranties of any kind, express or implied, including fitness for a particular purpose and non-infringement.':
    'Le service est fourni « en l’état » et « selon disponibilité », sans garantie d’aucune sorte, expresse ou implicite, y compris d’adéquation à un usage particulier ou d’absence de contrefaçon.',
  'To the maximum extent permitted by law, the project contributors are not liable for indirect, incidental or consequential damages, or for loss of data or content, arising from your use of the service. Nothing in these terms excludes liability that cannot be excluded by law.':
    'Dans toute la mesure permise par la loi, les contributeurs du projet ne sauraient être tenus responsables des dommages indirects, accessoires ou consécutifs, ni de la perte de données ou de contenu résultant de votre utilisation du service. Rien dans ces conditions n’exclut une responsabilité qui ne peut être exclue par la loi.',
  'These terms may be updated as the project evolves. The date at the top of this page shows the latest revision. Continued use after a change means you accept the updated terms.':
    'Ces conditions peuvent être mises à jour à mesure que le projet évolue. La date en haut de cette page indique la dernière révision. La poursuite de l’utilisation après une modification vaut acceptation des conditions mises à jour.',
  'Questions about these terms can be raised with the team through the project repository or during the 42 evaluation.':
    'Les questions concernant ces conditions peuvent être adressées à l’équipe via le dépôt du projet ou lors de l’évaluation 42.',
}

const dictionaries: Record<Lang, Record<string, string>> = { en: {}, ar, fr }

let stored: string | null = null

try {
  if (typeof window !== 'undefined') {
    stored = window.localStorage.getItem('fd-lang')
  }
} catch {
  // Browser storage may be unavailable.
}

let lang: Lang = stored === 'ar' || stored === 'fr' ? stored : 'en'

// Read before React mounts so the first paint already has the right direction.
if (typeof document !== 'undefined') {
  document.documentElement.lang = lang
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
}

export function getLang(): Lang {
  return lang
}

export function translateWith(target: Lang, text: string, vars?: Record<string, string | number>) {
  let out = dictionaries[target][text] ?? text
  for (const [key, value] of Object.entries(vars ?? {}))
    out = out.replaceAll(`{${key}}`, String(value))
  return out
}

// Same dictionary without a React hook, for plain modules (date formatting, API errors).
export function translate(text: string, vars?: Record<string, string | number>) {
  return translateWith(lang, text, vars)
}

export type I18n = {
  lang: Lang
  dir: 'ltr' | 'rtl'
  t: (text: string, vars?: Record<string, string | number>) => string
  setLang: (lang: Lang) => void
}

export const LanguageContext = createContext<I18n | null>(null)

// Keeps the non-React translate() in sync with the provider's language.
export function setActiveLang(next: Lang) {
  lang = next
}

export function useI18n(): I18n {
  const value = useContext(LanguageContext)
  if (!value) throw new Error('useI18n must be used inside LanguageProvider')
  return value
}
