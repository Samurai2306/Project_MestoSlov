import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { RouteService } from '../services/route.service';
import { catchAsync } from '../middleware/error.middleware';

const routeService = new RouteService();

export const getRoutes = catchAsync(async (req: AuthRequest, res: Response) => {
  const filters = {
    city: req.query.city as string,
    theme: req.query.theme as string,
    difficulty: req.query.difficulty as any,
    minPrice: req.query.minPrice ? parseFloat(req.query.minPrice as string) : undefined,
    maxPrice: req.query.maxPrice ? parseFloat(req.query.maxPrice as string) : undefined,
    search: req.query.search as string,
    sortBy: (req.query.sortBy as any) || 'newest',
    page: req.query.page ? parseInt(req.query.page as string) : 1,
    limit: req.query.limit ? parseInt(req.query.limit as string) : 20,
  };

  const result = await routeService.getRoutes(filters, req.user?.id);

  res.status(200).json(result);
});

export const getRouteById = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const route = await routeService.getRouteById(id, req.user?.id);

  // Инкрементируем просмотры
  await routeService.incrementViews(id);

  res.status(200).json(route);
});

export const getRouteContent = catchAsync(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  const { id } = req.params;
  const content = await routeService.getRouteContent(id, req.user.id);

  res.status(200).json(content);
});

export const getCities = catchAsync(async (req: AuthRequest, res: Response) => {
  const cities = await routeService.getCities();
  res.status(200).json({ cities });
});

export const getThemes = catchAsync(async (req: AuthRequest, res: Response) => {
  const themes = await routeService.getThemes();
  res.status(200).json({ themes });
});

