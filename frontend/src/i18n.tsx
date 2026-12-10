import { createContext, useCallback, useContext, useLayoutEffect, useState, type ReactNode } from 'react'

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
  'Most insightfull': 'الأكثر إفادة',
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
  'Most insightfull': 'Les plus instructifs',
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
}

const dictionaries: Record<Lang, Record<string, string>> = { en: {}, ar, fr }

const stored =
  typeof localStorage !== 'undefined' ? localStorage.getItem('fd-lang') : null
let lang: Lang = stored === 'ar' || stored === 'fr' ? stored : 'en'

// Read before React mounts so the first paint already has the right direction.
if (typeof document !== 'undefined') {
  document.documentElement.lang = lang
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
}

export function getLang(): Lang {
  return lang
}

function translateWith(target: Lang, text: string, vars?: Record<string, string | number>) {
  let out = dictionaries[target][text] ?? text
  for (const [key, value] of Object.entries(vars ?? {}))
    out = out.replaceAll(`{${key}}`, String(value))
  return out
}

// Same dictionary without a React hook, for plain modules (date formatting, API errors).
export function translate(text: string, vars?: Record<string, string | number>) {
  return translateWith(lang, text, vars)
}

type I18n = {
  lang: Lang
  dir: 'ltr' | 'rtl'
  t: (text: string, vars?: Record<string, string | number>) => string
  setLang: (lang: Lang) => void
}

const LanguageContext = createContext<I18n | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<Lang>(lang)
  lang = current

  useLayoutEffect(() => {
    document.documentElement.lang = current
    document.documentElement.dir = current === 'ar' ? 'rtl' : 'ltr'
    localStorage.setItem('fd-lang', current)
  }, [current])

  const t = useCallback(
    (text: string, vars?: Record<string, string | number>) => translateWith(current, text, vars),
    [current],
  )

  return (
    <LanguageContext.Provider value={{ lang: current, dir: current === 'ar' ? 'rtl' : 'ltr', t, setLang: setCurrent }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useI18n(): I18n {
  const value = useContext(LanguageContext)
  if (!value) throw new Error('useI18n must be used inside LanguageProvider')
  return value
}