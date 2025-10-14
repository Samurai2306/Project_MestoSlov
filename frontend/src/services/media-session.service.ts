/**
 * Media Session Service
 * Обеспечивает интеграцию с MediaSession API для управления
 * аудио с lock screen и Bluetooth устройств
 */

interface MediaMetadata {
  title: string;
  artist?: string;
  album?: string;
  artwork?: Array<{
    src: string;
    sizes: string;
    type: string;
  }>;
}

class MediaSessionService {
  private isSupported: boolean;

  constructor() {
    this.isSupported = 'mediaSession' in navigator;
  }

  /**
   * Установить метаданные текущего трека
   */
  setMetadata(metadata: MediaMetadata): void {
    if (!this.isSupported) return;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: metadata.title,
      artist: metadata.artist || 'МестоСлов',
      album: metadata.album || 'Аудиоэкскурсия',
      artwork: metadata.artwork || [
        {
          src: '/icons/icon-192x192.png',
          sizes: '192x192',
          type: 'image/png',
        },
        {
          src: '/icons/icon-512x512.png',
          sizes: '512x512',
          type: 'image/png',
        },
      ],
    });
  }

  /**
   * Установить обработчики для MediaSession
   */
  setActionHandlers(handlers: {
    play?: () => void;
    pause?: () => void;
    previoustrack?: () => void;
    nexttrack?: () => void;
    seekto?: (details: { seekTime: number }) => void;
    seekbackward?: () => void;
    seekforward?: () => void;
  }): void {
    if (!this.isSupported) return;

    // Play
    if (handlers.play) {
      navigator.mediaSession.setActionHandler('play', handlers.play);
    }

    // Pause
    if (handlers.pause) {
      navigator.mediaSession.setActionHandler('pause', handlers.pause);
    }

    // Previous track
    if (handlers.previoustrack) {
      navigator.mediaSession.setActionHandler('previoustrack', handlers.previoustrack);
    }

    // Next track
    if (handlers.nexttrack) {
      navigator.mediaSession.setActionHandler('nexttrack', handlers.nexttrack);
    }

    // Seek to
    if (handlers.seekto) {
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details.seekTime !== undefined && handlers.seekto) {
          handlers.seekto({ seekTime: details.seekTime });
        }
      });
    }

    // Seek backward (10 секунд назад)
    if (handlers.seekbackward) {
      navigator.mediaSession.setActionHandler('seekbackward', handlers.seekbackward);
    }

    // Seek forward (10 секунд вперед)
    if (handlers.seekforward) {
      navigator.mediaSession.setActionHandler('seekforward', handlers.seekforward);
    }
  }

  /**
   * Обновить состояние воспроизведения
   */
  setPlaybackState(state: 'none' | 'paused' | 'playing'): void {
    if (!this.isSupported) return;
    navigator.mediaSession.playbackState = state;
  }

  /**
   * Обновить позицию воспроизведения
   */
  setPositionState(state: {
    duration: number;
    playbackRate?: number;
    position: number;
  }): void {
    if (!this.isSupported) return;

    try {
      navigator.mediaSession.setPositionState({
        duration: state.duration,
        playbackRate: state.playbackRate || 1,
        position: state.position,
      });
    } catch (error) {
      console.error('Error setting position state:', error);
    }
  }

  /**
   * Очистить MediaSession
   */
  clear(): void {
    if (!this.isSupported) return;

    navigator.mediaSession.metadata = null;
    navigator.mediaSession.setActionHandler('play', null);
    navigator.mediaSession.setActionHandler('pause', null);
    navigator.mediaSession.setActionHandler('previoustrack', null);
    navigator.mediaSession.setActionHandler('nexttrack', null);
    navigator.mediaSession.setActionHandler('seekto', null);
    navigator.mediaSession.setActionHandler('seekbackward', null);
    navigator.mediaSession.setActionHandler('seekforward', null);
  }
}

export const mediaSessionService = new MediaSessionService();

