import { Router } from 'express';
import { prisma } from '../index';
import { AuthRequest, generateToken } from '../middleware/auth';
import { rateLimit } from '../middleware/rateLimit';
import { hashPassword, comparePassword, generateVerificationCode } from '../utils/crypto';
import { registerSchema, loginSchema, emailVerifySchema, updateProfileSchema } from '../utils/validators';
import { logger } from '../utils/logger';

export const userRouter = Router();

// ==================== 原有路由 ====================

// POST /api/users/register — 5次/15分钟
const registerLimiter = rateLimit({ windowMs: 15 * 60 * 1000, maxRequests: 5, message: '注册请求过于频繁，请15分钟后再试' });
userRouter.post('/register', registerLimiter, async (req, res) => {
  try {
    const validatedData = registerSchema.parse(req.body);

    const existingUser = await prisma.user.findUnique({
      where: { username: validatedData.username },
    });
    if (existingUser) {
      return res.status(400).json({ success: false, message: '该用户名已被注册' });
    }

    const passwordHash = await hashPassword(validatedData.password);

    const user = await prisma.user.create({
      data: {
        username: validatedData.username,
        passwordHash,
        nickname: validatedData.nickname || validatedData.username,
        email: validatedData.email || null,
      },
      select: { id: true, username: true, nickname: true, email: true, createdAt: true },
    });

    const token = generateToken({ id: user.id, username: user.username });

    logger.info(`新用户注册: ${user.username}`);

    res.status(201).json({
      success: true,
      message: '注册成功',
      data: { user, token },
    });
  } catch (error: any) {
    if (error.errors) {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// POST /api/users/login — 10次/15分钟（防暴力破解）
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, maxRequests: 10, message: '登录请求过于频繁，请15分钟后再试' });
userRouter.post('/login', loginLimiter, async (req, res) => {
  try {
    const validatedData = loginSchema.parse(req.body);

    let user;
    if (validatedData.email) {
      user = await prisma.user.findUnique({ where: { email: validatedData.email } });
    } else if (validatedData.username) {
      user = await prisma.user.findUnique({ where: { username: validatedData.username } });
    }

    if (!user || !user.passwordHash) {
      return res.status(401).json({ success: false, message: '用户名/邮箱或密码错误' });
    }

    const isValid = await comparePassword(validatedData.password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ success: false, message: '用户名/邮箱或密码错误' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = generateToken({ id: user.id, username: user.username });

    res.json({
      success: true,
      message: '登录成功',
      data: {
        user: { id: user.id, username: user.username, nickname: user.nickname },
        token,
      },
    });
  } catch (error: any) {
    if (error.errors) {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// GET /api/users/:id
userRouter.get('/:id', async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: parseInt(req.params.id, 10) },
      select: { id: true, username: true, nickname: true, email: true, phone: true, createdAt: true },
    });
    if (!user) {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }
    res.json({ success: true, data: user });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// ==================== 从 tauri 迁入的路由 ====================

// POST /api/users/verify-email - 发送邮箱验证码
userRouter.post('/verify-email', async (req, res) => {
  try {
    const validated = emailVerifySchema.safeParse(req.body);
    if (!validated.success) {
      return res.status(400).json({ success: false, message: validated.error.errors[0].message });
    }

    const { email, code } = validated.data;

    const existing = await prisma.emailVerification.findFirst({
      where: { email, code, used: false, expiresAt: { gt: new Date() } },
    });

    if (!existing) {
      return res.status(400).json({ success: false, message: '验证码无效或已过期' });
    }

    await prisma.user.updateMany({
      where: { email },
      data: { emailVerified: true, emailVerifiedAt: new Date() },
    });

    await prisma.emailVerification.update({
      where: { id: existing.id },
      data: { used: true },
    });

    res.json({ success: true, message: '邮箱验证成功' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// POST /api/users/send-verification - 发送验证码（限流 + 不返回验证码）
const sendVerificationLimiter = rateLimit({ windowMs: 60 * 1000, maxRequests: 1, message: '验证码发送过于频繁，请60秒后再试' });
userRouter.post('/send-verification', sendVerificationLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: '邮箱不能为空' });
    }

    // 检查该邮箱最近是否已发送过未过期的验证码
    const existingCode = await prisma.emailVerification.findFirst({
      where: { email, used: false, expiresAt: { gt: new Date() }, createdAt: { gt: new Date(Date.now() - 60 * 1000) } },
    });
    if (existingCode) {
      return res.status(429).json({ success: false, message: '验证码已发送，请查收邮件（60秒后可重新获取）' });
    }

    const code = generateVerificationCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 分钟

    await prisma.emailVerification.create({
      data: { email, code, expiresAt },
    });

    logger.info(`验证码已生成: ${email}`); // 日志中不记录验证码

    // TODO: 实际发送邮件逻辑
    // ⚠️ 安全修复：不再返回验证码，必须通过邮件发送
    res.json({ success: true, message: '验证码已发送到邮箱，请查收' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// POST /api/users/forgot-password - 忘记密码（限流 + 不返回验证码 + 不枚举邮箱）
const forgotPasswordLimiter = rateLimit({ windowMs: 60 * 1000, maxRequests: 1, message: '请求过于频繁，请60秒后再试' });
userRouter.post('/forgot-password', forgotPasswordLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: '邮箱不能为空' });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    // ⚠️ 安全修复：不返回不同消息来防止邮箱枚举
    // 无论邮箱是否注册，都返回相同消息
    if (!user) {
      return res.json({ success: true, message: '如果该邮箱已注册，你将收到重置密码的验证码' });
    }

    const code = generateVerificationCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.emailVerification.create({
      data: { email, code, expiresAt },
    });

    logger.info(`密码重置验证码已生成: ${email}`); // 不记录验证码

    // TODO: 实际发送邮件逻辑
    res.json({ success: true, message: '如果该邮箱已注册，你将收到重置密码的验证码' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// POST /api/users/reset-password - 重置密码
userRouter.post('/reset-password', async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json({ success: false, message: '参数不完整' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: '密码至少 6 位' });
    }

    const verification = await prisma.emailVerification.findFirst({
      where: { email, code, used: false, expiresAt: { gt: new Date() } },
    });

    if (!verification) {
      return res.status(400).json({ success: false, message: '验证码无效或已过期' });
    }

    const passwordHash = await hashPassword(newPassword);

    await prisma.user.update({
      where: { email },
      data: { passwordHash },
    });

    await prisma.emailVerification.update({
      where: { id: verification.id },
      data: { used: true },
    });

    res.json({ success: true, message: '密码重置成功' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// GET /api/users/me - 获取当前用户信息
userRouter.get('/me', async (req: AuthRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true, username: true, nickname: true, email: true, phone: true,
        avatarUrl: true, emailVerified: true, phoneVerified: true,
        subscriptionPlan: true, subscriptionStatus: true, subscriptionExpiresAt: true,
        lastLoginAt: true, createdAt: true,
      },
    });
    if (!user) {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }
    res.json({ success: true, data: user });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// PUT /api/users/profile - 更新用户资料
userRouter.put('/profile', async (req: AuthRequest, res) => {
  try {
    const validated = updateProfileSchema.safeParse(req.body);
    if (!validated.success) {
      return res.status(400).json({ success: false, message: validated.error.errors[0].message });
    }

    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: validated.data,
      select: {
        id: true, username: true, nickname: true, email: true, phone: true,
        avatarUrl: true, updatedAt: true,
      },
    });

    res.json({ success: true, message: '资料更新成功', data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// PUT /api/users/password - 修改密码
userRouter.put('/password', async (req: AuthRequest, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
      return res.status(400).json({ success: false, message: '请提供旧密码和新密码' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user || !user.passwordHash) {
      return res.status(400).json({ success: false, message: '用户不存在' });
    }

    const isValid = await comparePassword(oldPassword, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ success: false, message: '旧密码不正确' });
    }

    const passwordHash = await hashPassword(newPassword);
    await prisma.user.update({ where: { id: req.user!.id }, data: { passwordHash } });

    res.json({ success: true, message: '密码修改成功' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});
