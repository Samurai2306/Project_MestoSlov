import { usePlayerStore } from '../store/usePlayerStore';
import { useNavigationStore } from '../store/useNavigationStore';

/**
 * Вычисляет расстояние между двумя точками в метрах (формула Haversine)
 */
function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371e3; // Радиус Земли в метрах
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * GPS Navigation Service
 * Отслеживает местоположение пользователя и автоматически переключает точки маршрута
 */
class GpsNavigationService {
  private checkInterval: number | null = null;
  private readonly CHECK_INTERVAL_MS = 2000; // Проверка каждые 2 секунды

  /**
   * Запустить навигацию
   */
  start(): void {
    if (this.checkInterval) {
      return; // Уже запущено
    }

    // Запускаем GPS трекинг
    useNavigationStore.getState().startTracking();

    // Запускаем периодическую проверку расстояния до точек
    this.checkInterval = window.setInterval(() => {
      this.checkProximity();
    }, this.CHECK_INTERVAL_MS);

    console.log('GPS Navigation started');
  }

  /**
   * Остановить навигацию
   */
  stop(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }

    useNavigationStore.getState().stopTracking();

    console.log('GPS Navigation stopped');
  }

  /**
   * Проверить близость к точкам маршрута
   */
  private checkProximity(): void {
    const { userLocation } = useNavigationStore.getState();
    const { points, currentPointIndex, isPlaying } = usePlayerStore.getState();

    if (!userLocation || points.length === 0) {
      return;
    }

    const currentPoint = points[currentPointIndex];
    if (!currentPoint) {
      return;
    }

    // Вычисляем расстояние до текущей точки
    const distance = calculateDistance(
      userLocation.lat,
      userLocation.lng,
      currentPoint.lat,
      currentPoint.lng
    );

    // Если пользователь находится в радиусе триггера
    if (distance <= currentPoint.triggerRadiusMeters) {
      // Если аудио не играет, запускаем воспроизведение
      if (!isPlaying) {
        usePlayerStore.getState().play();
        console.log(`Triggered point ${currentPointIndex + 1}: ${currentPoint.title}`);
      }
    }

    // Проверяем, нужно ли переключиться на следующую точку
    // (если аудио закончилось и есть следующая точка)
    const nextPoint = points[currentPointIndex + 1];
    if (nextPoint) {
      const nextDistance = calculateDistance(
        userLocation.lat,
        userLocation.lng,
        nextPoint.lat,
        nextPoint.lng
      );

      // Если мы ближе к следующей точке, чем к текущей
      if (nextDistance < distance && nextDistance <= nextPoint.triggerRadiusMeters) {
        usePlayerStore.getState().nextPoint();
        console.log(`Auto-advanced to point ${currentPointIndex + 2}: ${nextPoint.title}`);
      }
    }
  }

  /**
   * Получить расстояние до следующей точки
   */
  getDistanceToNextPoint(): number | null {
    const { userLocation } = useNavigationStore.getState();
    const { points, currentPointIndex } = usePlayerStore.getState();

    if (!userLocation || currentPointIndex >= points.length) {
      return null;
    }

    const nextPoint = points[currentPointIndex];
    if (!nextPoint) {
      return null;
    }

    return calculateDistance(
      userLocation.lat,
      userLocation.lng,
      nextPoint.lat,
      nextPoint.lng
    );
  }

  /**
   * Проверить, находится ли пользователь в радиусе точки
   */
  isNearPoint(pointIndex: number, threshold?: number): boolean {
    const { userLocation } = useNavigationStore.getState();
    const { points } = usePlayerStore.getState();

    if (!userLocation || pointIndex >= points.length) {
      return false;
    }

    const point = points[pointIndex];
    const distance = calculateDistance(
      userLocation.lat,
      userLocation.lng,
      point.lat,
      point.lng
    );

    const radiusToCheck = threshold || point.triggerRadiusMeters;
    return distance <= radiusToCheck;
  }
}

export const gpsNavigationService = new GpsNavigationService();

