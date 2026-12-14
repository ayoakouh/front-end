/** Values of the login form. */
export interface LoginForm {
  email: string
  password: string
}

/** Values of the registration form; `verifyPassword` is client-side only. */
export interface RegisterForm {
  username: string
  email: string
  password: string
  verifyPassword: string
}

/** Values of the three-step password reset form; `verifyPassword` is client-side only. */
export interface ResetPasswordForm {
  email: string
  code: string
  password: string
  verifyPassword: string
}

/** Settings page forms; `confirmPassword` is client-side only. */
export interface ProfileForm {
  username: string
  bio: string
}

export interface ChangePasswordForm {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export interface DeleteAccountForm {
  confirm: string
  code: string
}
