/**
 * Evaluates password strength level (0-4) and descriptive label.
 */
export function getPasswordStrength(password) {
  if (!password) {
    return {
      label: "Enter a new password",
      level: 0,
    };
  }

  let strength = 0;

  if (password.length >= 8) strength++;
  if (/[A-Z]/.test(password)) strength++;
  if (/[0-9]/.test(password)) strength++;
  if (/[^A-Za-z0-9]/.test(password)) strength++;

  if (strength <= 1) {
    return { label: "Weak password", level: 1 };
  }
  if (strength === 2) {
    return { label: "Fair password", level: 2 };
  }
  if (strength === 3) {
    return { label: "Good password", level: 3 };
  }
  return { label: "Strong password", level: 4 };
}

export const PASSWORD_REQUIREMENTS = [
  "At least 8 characters",
  "One uppercase letter",
  "One number",
  "One special character",
];
