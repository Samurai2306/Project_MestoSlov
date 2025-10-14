import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { AuthService } from '../services/auth.service';
import { catchAsync } from '../middleware/error.middleware';

const authService = new AuthService();

export const register = catchAsync(async (req: AuthRequest, res: Response) => {
  const { user, tokens } = await authService.register(req.body);

  res.status(201).json({
    user,
    tokens,
  });
});

export const login = catchAsync(async (req: AuthRequest, res: Response) => {
  const { user, tokens } = await authService.login(req.body);

  res.status(200).json({
    user,
    tokens,
  });
});

export const refresh = catchAsync(async (req: AuthRequest, res: Response) => {
  const { refreshToken } = req.body;
  const tokens = await authService.refreshAccessToken(refreshToken);

  res.status(200).json(tokens);
});

export const logout = catchAsync(async (req: AuthRequest, res: Response) => {
  const token = req.headers.authorization?.split(' ')[1];
  const { refreshToken } = req.body;

  if (token) {
    await authService.logout(token, refreshToken);
  }

  res.status(200).json({
    message: 'Logged out successfully',
  });
});

export const changePassword = catchAsync(async (req: AuthRequest, res: Response) => {
  const { oldPassword, newPassword } = req.body;
  
  if (!req.user) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  await authService.changePassword(req.user.id, oldPassword, newPassword);

  res.status(200).json({
    message: 'Password changed successfully',
  });
});

