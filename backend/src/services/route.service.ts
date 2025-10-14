import { AppDataSource } from '../config/database.config';
import { Route, RouteStatus, RouteDifficulty } from '../models/Route';
import { RoutePoint } from '../models/RoutePoint';
import { User } from '../models/User';
import { Purchase, PurchaseStatus } from '../models/Purchase';
import { AppError } from '../middleware/error.middleware';
import { CacheService } from '../config/redis.config';
import { Brackets } from 'typeorm';

interface RouteFilters {
  city?: string;
  theme?: string;
  difficulty?: RouteDifficulty;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  sortBy?: 'rating' | 'popularity' | 'newest';
  page?: number;
  limit?: number;
}

interface PaginationResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class RouteService {
  private routeRepository = AppDataSource.getRepository(Route);
  private routePointRepository = AppDataSource.getRepository(RoutePoint);
  private purchaseRepository = AppDataSource.getRepository(Purchase);

  /**
   * Получить список маршрутов с фильтрацией
   */
  async getRoutes(
    filters: RouteFilters,
    userId?: string
  ): Promise<PaginationResult<Route>> {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    // Создаем query builder
    let query = this.routeRepository
      .createQueryBuilder('route')
      .leftJoinAndSelect('route.author', 'author')
      .where('route.status = :status', { status: RouteStatus.PUBLISHED });

    // Применяем фильтры
    if (filters.city) {
      query.andWhere('route.city = :city', { city: filters.city });
    }

    if (filters.theme) {
      query.andWhere('route.theme = :theme', { theme: filters.theme });
    }

    if (filters.difficulty) {
      query.andWhere('route.difficulty = :difficulty', { difficulty: filters.difficulty });
    }

    if (filters.minPrice !== undefined) {
      query.andWhere('route.price >= :minPrice', { minPrice: filters.minPrice });
    }

    if (filters.maxPrice !== undefined) {
      query.andWhere('route.price <= :maxPrice', { maxPrice: filters.maxPrice });
    }

    // Поиск по тексту
    if (filters.search) {
      query.andWhere(
        new Brackets((qb) => {
          qb.where('route.title ILIKE :search', { search: `%${filters.search}%` })
            .orWhere('route.description ILIKE :search', { search: `%${filters.search}%` })
            .orWhere('route.city ILIKE :search', { search: `%${filters.search}%` });
        })
      );
    }

    // Сортировка
    switch (filters.sortBy) {
      case 'rating':
        query.orderBy('route.rating', 'DESC');
        break;
      case 'popularity':
        query.orderBy('route.purchasesCount', 'DESC');
        break;
      case 'newest':
      default:
        query.orderBy('route.publishedAt', 'DESC');
        break;
    }

    // Получаем данные с пагинацией
    const [data, total] = await query
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    // Если передан userId, проверяем куплен ли маршрут
    if (userId) {
      const routeIds = data.map((r) => r.id);
      const purchases = await this.purchaseRepository.find({
        where: {
          userId,
          routeId: query as any, // TypeORM In clause
          status: PurchaseStatus.COMPLETED,
        },
        select: ['routeId'],
      });

      const purchasedIds = new Set(purchases.map((p) => p.routeId));
      data.forEach((route: any) => {
        route.isPurchased = purchasedIds.has(route.id);
      });
    }

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Получить детали маршрута
   */
  async getRouteById(routeId: string, userId?: string): Promise<any> {
    // Пробуем получить из кэша
    const cached = await CacheService.getCachedRoute(routeId);
    if (cached) {
      return cached;
    }

    const route = await this.routeRepository.findOne({
      where: { id: routeId, status: RouteStatus.PUBLISHED },
      relations: ['author'],
    });

    if (!route) {
      throw new AppError(404, 'Route not found');
    }

    // Получаем preview точек (первые 2-3)
    const previewPoints = await this.routePointRepository.find({
      where: { routeId },
      order: { sequenceNumber: 'ASC' },
      take: 3,
      select: ['id', 'sequenceNumber', 'title', 'lat', 'lng'],
    });

    // Проверяем, куплен ли маршрут
    let isPurchased = false;
    if (userId) {
      const purchase = await this.purchaseRepository.findOne({
        where: {
          userId,
          routeId,
          status: PurchaseStatus.COMPLETED,
        },
      });
      isPurchased = !!purchase;
    }

    const result = {
      ...route,
      previewPoints,
      isPurchased,
    };

    // Кэшируем
    await CacheService.cacheRoute(routeId, result);

    return result;
  }

  /**
   * Получить полный контент маршрута (только для владельцев)
   */
  async getRouteContent(routeId: string, userId: string): Promise<any> {
    // Проверяем доступ
    const hasAccess = await this.checkUserAccess(routeId, userId);
    if (!hasAccess) {
      throw new AppError(403, 'You need to purchase this route to access its content');
    }

    const route = await this.routeRepository.findOne({
      where: { id: routeId },
    });

    if (!route) {
      throw new AppError(404, 'Route not found');
    }

    // Получаем все точки с полной информацией
    const points = await this.routePointRepository.find({
      where: { routeId },
      order: { sequenceNumber: 'ASC' },
    });

    // TODO: Генерировать signed URLs для аудио
    // Это будет реализовано в S3Service

    return {
      id: route.id,
      title: route.title,
      points: points.map((p) => ({
        id: p.id,
        sequenceNumber: p.sequenceNumber,
        lat: p.lat,
        lng: p.lng,
        title: p.title,
        description: p.description,
        audioUrl: p.audioUrl, // TODO: Replace with signed URL
        audioDurationSeconds: p.audioDurationSeconds,
        transcript: p.transcript,
        triggerRadiusMeters: p.triggerRadiusMeters,
      })),
    };
  }

  /**
   * Проверить, есть ли у пользователя доступ к маршруту
   */
  async checkUserAccess(routeId: string, userId: string): Promise<boolean> {
    // Проверяем, является ли пользователь автором
    const route = await this.routeRepository.findOne({
      where: { id: routeId },
      select: ['authorId'],
    });

    if (route?.authorId === userId) {
      return true;
    }

    // Проверяем покупку
    const purchase = await this.purchaseRepository.findOne({
      where: {
        userId,
        routeId,
        status: PurchaseStatus.COMPLETED,
      },
    });

    return !!purchase;
  }

  /**
   * Инкрементировать счетчик просмотров
   */
  async incrementViews(routeId: string): Promise<void> {
    await this.routeRepository.increment({ id: routeId }, 'viewsCount', 1);
    // Инвалидируем кэш
    await CacheService.invalidateRoute(routeId);
  }

  /**
   * Получить список доступных городов
   */
  async getCities(): Promise<{ name: string; routesCount: number }[]> {
    const result = await this.routeRepository
      .createQueryBuilder('route')
      .select('route.city', 'name')
      .addSelect('COUNT(route.id)', 'routesCount')
      .where('route.status = :status', { status: RouteStatus.PUBLISHED })
      .groupBy('route.city')
      .orderBy('routesCount', 'DESC')
      .getRawMany();

    return result.map((r) => ({
      name: r.name,
      routesCount: parseInt(r.routesCount, 10),
    }));
  }

  /**
   * Получить список тем
   */
  async getThemes(): Promise<{ name: string; routesCount: number }[]> {
    const result = await this.routeRepository
      .createQueryBuilder('route')
      .select('route.theme', 'name')
      .addSelect('COUNT(route.id)', 'routesCount')
      .where('route.status = :status', { status: RouteStatus.PUBLISHED })
      .andWhere('route.theme IS NOT NULL')
      .groupBy('route.theme')
      .orderBy('routesCount', 'DESC')
      .getRawMany();

    return result.map((r) => ({
      name: r.name,
      routesCount: parseInt(r.routesCount, 10),
    }));
  }
}

