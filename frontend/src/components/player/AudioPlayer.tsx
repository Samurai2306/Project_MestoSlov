import { useEffect, useRef } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2 } from 'lucide-react';
import { usePlayerStore } from '../../store/usePlayerStore';
import { mediaSessionService } from '../../services/media-session.service';

export default function AudioPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const {
    points,
    currentPointIndex,
    isPlaying,
    currentTime,
    duration,
    volume,
    play,
    pause,
    seek,
    setVolume,
    setCurrentTime,
    setDuration,
    nextPoint,
    previousPoint,
  } = usePlayerStore();

  const currentPoint = points[currentPointIndex];

  // Управление воспроизведением
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.play().catch(console.error);
    } else {
      audio.pause();
    }
  }, [isPlaying]);

  // Загрузка нового аудио при смене точки
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentPoint) return;

    audio.src = currentPoint.audioUrl;
    audio.load();

    if (isPlaying) {
      audio.play().catch(console.error);
    }
  }, [currentPointIndex, currentPoint, isPlaying]);

  // Обновление громкости
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = volume;
    }
  }, [volume]);

  // MediaSession API
  useEffect(() => {
    if (!currentPoint) return;

    mediaSessionService.setMetadata({
      title: currentPoint.title,
      artist: 'МестоСлов',
      album: usePlayerStore.getState().routeTitle || 'Аудиоэкскурсия',
    });

    mediaSessionService.setActionHandlers({
      play: () => play(),
      pause: () => pause(),
      previoustrack: () => previousPoint(),
      nexttrack: () => nextPoint(),
      seekto: ({ seekTime }) => seek(seekTime),
      seekbackward: () => seek(Math.max(0, currentTime - 10)),
      seekforward: () => seek(Math.min(duration, currentTime + 10)),
    });

    return () => {
      mediaSessionService.clear();
    };
  }, [currentPoint, currentTime, duration]);

  // Обработчики аудио событий
  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      
      // Обновляем MediaSession position
      mediaSessionService.setPositionState({
        duration: audioRef.current.duration,
        position: audioRef.current.currentTime,
      });
    }
  };

  const handleEnded = () => {
    // Автоматически переходим к следующей точке
    if (currentPointIndex < points.length - 1) {
      nextPoint();
    } else {
      pause();
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    seek(time);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!currentPoint) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white shadow-lg border-t border-gray-200 z-50">
      <audio
        ref={audioRef}
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
      />

      <div className="max-w-7xl mx-auto px-4 py-4">
        {/* Track Info */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold text-gray-900 truncate">
              {currentPoint.title}
            </h3>
            <p className="text-xs text-gray-500">
              Точка {currentPointIndex + 1} из {points.length}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-3">
          <input
            type="range"
            min="0"
            max={duration || 0}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            style={{
              background: `linear-gradient(to right, #2563eb 0%, #2563eb ${(currentTime / duration) * 100}%, #e5e7eb ${(currentTime / duration) * 100}%, #e5e7eb 100%)`,
            }}
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={previousPoint}
              disabled={currentPointIndex === 0}
              className="p-2 text-gray-700 hover:text-primary-600 disabled:opacity-30 disabled:cursor-not-allowed transition"
            >
              <SkipBack className="w-5 h-5" />
            </button>

            <button
              onClick={isPlaying ? pause : play}
              className="p-3 bg-primary-600 text-white rounded-full hover:bg-primary-700 transition"
            >
              {isPlaying ? (
                <Pause className="w-6 h-6" />
              ) : (
                <Play className="w-6 h-6" />
              )}
            </button>

            <button
              onClick={nextPoint}
              disabled={currentPointIndex === points.length - 1}
              className="p-2 text-gray-700 hover:text-primary-600 disabled:opacity-30 disabled:cursor-not-allowed transition"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>

          {/* Volume */}
          <div className="flex items-center space-x-2">
            <Volume2 className="w-5 h-5 text-gray-600" />
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-24 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

