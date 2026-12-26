/**
 * Password Validation Utility
 *
 * Requirements:
 * - Minimum 8 characters
 * - At least 1 uppercase letter
 * - At least 1 lowercase letter
 * - At least 1 number
 */

export interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
  strength: "weak" | "medium" | "strong";
}

const PASSWORD_RULES = {
  minLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecial: false,
};

const SPECIAL_CHARS = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/;

export function validatePassword(password: string): PasswordValidationResult {
  const errors: string[] = [];
  let strengthScore = 0;

  // Check minimum length
  if (password.length < PASSWORD_RULES.minLength) {
    errors.push(
      `รหัสผ่านต้องยาวอย่างน้อย ${PASSWORD_RULES.minLength} ตัวอักษร`
    );
  } else {
    strengthScore++;
    if (password.length >= 12) strengthScore++;
  }

  // Check uppercase
  if (PASSWORD_RULES.requireUppercase && !/[A-Z]/.test(password)) {
    errors.push("รหัสผ่านต้องมีตัวพิมพ์ใหญ่อย่างน้อย 1 ตัว");
  } else {
    strengthScore++;
  }

  // Check lowercase
  if (PASSWORD_RULES.requireLowercase && !/[a-z]/.test(password)) {
    errors.push("รหัสผ่านต้องมีตัวพิมพ์เล็กอย่างน้อย 1 ตัว");
  } else {
    strengthScore++;
  }

  // Check number
  if (PASSWORD_RULES.requireNumber && !/[0-9]/.test(password)) {
    errors.push("รหัสผ่านต้องมีตัวเลขอย่างน้อย 1 ตัว");
  } else {
    strengthScore++;
  }

  // Check special character (optional)
  if (PASSWORD_RULES.requireSpecial && !SPECIAL_CHARS.test(password)) {
    errors.push(
      "รหัสผ่านต้องมีอักขระพิเศษอย่างน้อย 1 ตัว (!@#$%^&*...)"
    );
  } else if (PASSWORD_RULES.requireSpecial) {
    strengthScore++;
  }

  // Determine strength
  let strength: "weak" | "medium" | "strong" = "weak";
  if (strengthScore >= 4) strength = "strong";
  else if (strengthScore >= 2) strength = "medium";

  return {
    isValid: errors.length === 0,
    errors,
    strength,
  };
}

/**
 * Zod refinement for password validation
 * Use with: z.string().refine(isStrongPassword, { message: 'Password is too weak' })
 */
export function isStrongPassword(password: string): boolean {
  return validatePassword(password).isValid;
}

/**
 * Get password validation error message for Zod
 */
export function getPasswordErrorMessage(password: string): string {
  const result = validatePassword(password);
  return result.errors[0] || "รหัสผ่านไม่ถูกต้อง";
}
