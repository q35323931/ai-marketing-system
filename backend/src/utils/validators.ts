import { z } from 'zod';

/**
 * 用户注册验证 Schema
 */
export const registerSchema = z.object({
  username: z.string().min(1, '用户名不能为空').max(20, '用户名不能超过 20 位'),
  email: z.string().min(1, '邮箱不能为空').email('邮箱格式不正确').optional(),
  password: z.string().min(6, '密码至少 6 位').max(20, '密码不能超过 20 位'),
  nickname: z.string().min(1, '昵称不能为空').max(20, '昵称不能超过 20 位').optional(),
});

/**
 * 用户登录验证 Schema
 */
export const loginSchema = z.object({
  username: z.string().min(1, '用户名不能为空').optional(),
  email: z.string().email('邮箱格式不正确').optional(),
  password: z.string().min(1, '密码不能为空'),
});

/**
 * 邮箱验证 Schema
 */
export const emailVerifySchema = z.object({
  email: z.string().min(1, '邮箱不能为空').email('邮箱格式不正确'),
  code: z.string().length(6, '验证码为 6 位数字'),
});

/**
 * 密码重置 Schema
 */
export const passwordResetSchema = z.object({
  token: z.string().min(1, 'Token 不能为空'),
  password: z.string().min(6, '密码至少 6 位').max(20, '密码不能超过 20 位'),
});

/**
 * 更新用户资料 Schema
 */
export const updateProfileSchema = z.object({
  nickname: z.string().max(20, '昵称不能超过 20 位').optional(),
  avatarUrl: z.string().url('头像 URL 格式不正确').optional(),
  phone: z.string().optional(),
});

// 类型导出
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type EmailVerifyInput = z.infer<typeof emailVerifySchema>;
export type PasswordResetInput = z.infer<typeof passwordResetSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
