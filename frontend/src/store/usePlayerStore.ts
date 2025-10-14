import { create } from 'zustand';

interface RoutePoint {
  id: string;
  sequenceNumber: number;
  lat: number;
  lng: number;
  title: string;
  description?: string;
  audioUrl: string;
  audioDurationSeconds: number;
  transcript?: string;
  triggerRadiusMeters: number;
}

interface PlayerState {
  // Route data
  routeId: string | null;
  routeTitle: string | null;
  points: RoutePoint[];
  currentPointIndex: number;

  // Player state
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  
  // Loading state
  isLoading: boolean;
  error: string | null;

  // Actions
  loadRoute: (routeId: string, title: string, points: RoutePoint[]) => void;
  setCurrentPoint: (index: number) => void;
  play: () => void;
  pause: () => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  setCurrentTime: (time: number) => void;
  setDuration: (duration: number) => void;
  nextPoint: () => void;
  previousPoint: () => void;
  reset: () => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  routeId: null,
  routeTitle: null,
  points: [],
  currentPointIndex: 0,
  
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 1,
  
  isLoading: false,
  error: null,

  loadRoute: (routeId, title, points) => {
    set({
      routeId,
      routeTitle: title,
      points,
      currentPointIndex: 0,
      isPlaying: false,
      currentTime: 0,
      error: null,
    });
  },

  setCurrentPoint: (index) => {
    const { points } = get();
    if (index >= 0 && index < points.length) {
      set({
        currentPointIndex: index,
        currentTime: 0,
        isPlaying: false,
      });
    }
  },

  play: () => set({ isPlaying: true }),
  pause: () => set({ isPlaying: false }),
  
  seek: (time) => set({ currentTime: time }),
  setVolume: (volume) => set({ volume: Math.max(0, Math.min(1, volume)) }),
  setCurrentTime: (time) => set({ currentTime: time }),
  setDuration: (duration) => set({ duration }),

  nextPoint: () => {
    const { currentPointIndex, points } = get();
    if (currentPointIndex < points.length - 1) {
      set({
        currentPointIndex: currentPointIndex + 1,
        currentTime: 0,
        isPlaying: true,
      });
    }
  },

  previousPoint: () => {
    const { currentPointIndex } = get();
    if (currentPointIndex > 0) {
      set({
        currentPointIndex: currentPointIndex - 1,
        currentTime: 0,
        isPlaying: true,
      });
    }
  },

  reset: () => {
    set({
      routeId: null,
      routeTitle: null,
      points: [],
      currentPointIndex: 0,
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      error: null,
    });
  },
}));

