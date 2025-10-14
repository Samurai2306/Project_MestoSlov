import { create } from 'zustand';

interface UserLocation {
  lat: number;
  lng: number;
  accuracy: number;
}

interface NavigationState {
  userLocation: UserLocation | null;
  isTracking: boolean;
  error: string | null;
  watchId: number | null;

  // Actions
  startTracking: () => void;
  stopTracking: () => void;
  updateLocation: (location: UserLocation) => void;
  setError: (error: string | null) => void;
}

export const useNavigationStore = create<NavigationState>((set, get) => ({
  userLocation: null,
  isTracking: false,
  error: null,
  watchId: null,

  startTracking: () => {
    if (!navigator.geolocation) {
      set({ error: 'Geolocation is not supported by your browser' });
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        set({
          userLocation: {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy,
          },
          error: null,
          isTracking: true,
        });
      },
      (error) => {
        set({
          error: error.message,
          isTracking: false,
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0,
      }
    );

    set({ watchId, isTracking: true });
  },

  stopTracking: () => {
    const { watchId } = get();
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
    }
    set({
      isTracking: false,
      watchId: null,
    });
  },

  updateLocation: (location) => {
    set({ userLocation: location });
  },

  setError: (error) => {
    set({ error });
  },
}));

