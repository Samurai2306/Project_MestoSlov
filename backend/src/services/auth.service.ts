import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../config/database.config';
import { User, UserRole } from '../models/User';
import { RefreshToken } from '../models/RefreshToken';
import { config } from '../config/app.config';
import { AppError } from '../middleware/error.middleware';
import { CacheService } from '../config/redis.config';

interface RegisterInput {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  role?: UserRole;
}

interface LoginInput {
  email: string;
  password: string;
}

interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export class AuthService {
  private userRepository = AppDataSource.getRepository(User);
  private refreshTokenRepository = AppDataSource.getRepository(RefreshToken);

  /**
   * Регистрация нового пользователя
   */
  async register(input: RegisterInput): Promise<{ user: User; tokens: TokenPair }> {
    // Проверяем, не существует ли уже пользователь
    const existingUser = await this.userRepository.findOne({
      where: { email: input.email },
    });

    if (existingUser) {
      throw new AppError(409, 'User with this email already exists');
    }

    // Хэшируем пароль
    const passwordHash = await bcrypt.hash(input.password, 10);

    // Создаем пользователя
    const user = this.userRepository.create({
      email: input.email,
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      role: input.role || UserRole.USER,
    });

    await this.userRepository.save(user);

    // Генерируем токены
    const tokens = await this.generateTokenPair(user);

    return { user, tokens };
  }

  /**
   * Вход в систему
   */
  async login(input: LoginInput): Promise<{ user: User; tokens: TokenPair }> {
    // Находим пользователя
    const user = await this.userRepository.findOne({
      where: { email: input.email },
    });

    if (!user) {
      throw new AppError(401, 'Invalid email or password');
    }

    // Проверяем активность
    if (!user.isActive) {
      throw new AppError(403, 'Account is disabled');
    }

    // Проверяем пароль
    const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new AppError(401, 'Invalid email or password');
    }

    // Обновляем время последнего входа
    user.lastLoginAt = new Date();
    await this.userRepository.save(user);

    // Генерируем токены
    const tokens = await this.generateTokenPair(user);

    return { user, tokens };
  }

  /**
   * Обновление access token через refresh token
   */
  async refreshAccessToken(refreshToken: string): Promise<TokenPair> {
    // Верифицируем refresh token
    let decoded: any;
    try {
      decoded = jwt.verify(refreshToken, config.jwt.secret);
    } catch (error) {
      throw new AppError(401, 'Invalid refresh token');
    }

    // Проверяем, существует ли refresh token в БД
    const storedToken = await this.refreshTokenRepository.findOne({
      where: { token: refreshToken },
      relations: ['user'],
    });

    if (!storedToken || storedToken.expiresAt < new Date()) {
      throw new AppError(401, 'Refresh token expired or invalid');
    }

    // Генерируем новую пару токенов
    const tokens = await this.generateTokenPair(storedToken.user);

    // Удаляем старый refresh token
    await this.refreshTokenRepository.remove(storedToken);

    return tokens;
  }

  /**
   * Выход из системы
   */
  async logout(accessToken: string, refreshToken?: string): Promise<void> {
    // Добавляем access token в blacklist
    const decoded = jwt.decode(accessToken) as any;
    if (decoded && decoded.exp) {
      const expiresIn = decoded.exp - Math.floor(Date.now() / 1000);
      if (expiresIn > 0) {
        await CacheService.addToBlacklist(accessToken, expiresIn);
      }
    }

    // Удаляем refresh token из БД
    if (refreshToken) {
      await this.refreshTokenRepository.delete({ token: refreshToken });
    }
  }

  /**
   * Генерация пары токенов (access + refresh)
   */
  private async generateTokenPair(user: User): Promise<TokenPair> {
    const payload = {
      id: user.id,
      email: user.email,
      role: user.role,
    };

    // Access Token
    const accessToken = jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });

    // Refresh Token
    const refreshToken = jwt.sign(
      { id: user.id, type: 'refresh' },
      config.jwt.secret,
      { expiresIn: config.jwt.refreshExpiresIn }
    );

    // Сохраняем refresh token в БД
    const refreshTokenEntity = this.refreshTokenRepository.create({
      userId: user.id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 дней
    });

    await this.refreshTokenRepository.save(refreshTokenEntity);

    // Время жизни access token в секундах
    const decoded = jwt.decode(accessToken) as any;
    const expiresIn = decoded.exp - Math.floor(Date.now() / 1000);

    return {
      accessToken,
      refreshToken,
      expiresIn,
    };
  }

  /**
   * Смена пароля
   */
  async changePassword(
    userId: string,
    oldPassword: string,
    newPassword: string
  ): Promise<void> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new AppError(404, 'User not found');
    }

    // Проверяем старый пароль
    const isPasswordValid = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!isPasswordValid) {
      throw new AppError(401, 'Invalid old password');
    }

    // Хэшируем новый пароль
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await this.userRepository.save(user);

    // Инвалидируем все refresh tokens пользователя
    await this.refreshTokenRepository.delete({ userId });
  }
}

