const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return "Email is required.";
  if (!EMAIL_REGEX.test(trimmed)) return "Please enter a valid email address.";
  return null;
}

export function validatePassword(
  password: string,
  isSignup = false
): string | null {
  if (!password) return "Password is required.";
  if (isSignup && password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (isSignup && !/[A-Za-z]/.test(password)) {
    return "Password must contain at least one letter.";
  }
  if (isSignup && !/\d/.test(password)) {
    return "Password must contain at least one number.";
  }
  return null;
}
