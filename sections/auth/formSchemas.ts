import * as yup from 'yup'

export const signinSchema = yup.object({
  email: yup.string().email('Invalid email format').required('Email is required'),
  password: yup.string().required('Password is required').min(6, 'Password must be at least 8 characters'),
  remember: yup.boolean().default(false),
});

export const signupSchema = yup.object({
  email: yup
    .string()
    .email('Invalid email format')
    .required('Email is required'),

  fullName: yup
    .string()
    .trim()
    .min(2, "Enter your full name")
    .max(120, 'Maximum of 120 characters')
    .required('Enter your full name'),
  // Optional, same rule as the backend: 3–30 letters, numbers, dots, dashes or underscores.
  username: yup
    .string()
    .trim()
    .transform((v) => v || undefined)
    .matches(/^[a-zA-Z0-9._-]{3,30}$/, { message: 'Username: 3–30 letters, numbers, dots, dashes or underscores', excludeEmptyString: true })
    .optional(),

  // Same rules as the backend (and the app).
  password: yup
    .string()
    .required('Password is required')
    .min(8, 'Password must be at least 8 characters')
    .matches(/[A-Z]/, 'Include an uppercase letter')
    .matches(/\d/, 'Include a number'),
});

export const resetPasswordSchema = yup.object({
  password: yup
    .string()
    .required('Password is required')
    .min(8, 'Password must be at least 8 characters'),
  newPassword: yup
    .string()
    .required('Password is required')
    .min(8, 'Password must be at least 8 characters'),
});