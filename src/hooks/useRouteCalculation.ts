import { useState, useEffect, useCallback } from 'react';
import { RouteService, RouteData, RouteRequest } from '../services/routeService';
import { WeatherService, WeatherData } from '../services/weatherService';

interface UseRouteCalculationProps {
  origin: string;
  destination: string;
  waypoints?: string[];
  travelMode: 'WALKING' | 'CYCLING' | 'DRIVING';
  routeType: 'eco' | 'fitness' | 'explore';
}

interface UseRouteCalculationReturn {
  routeData: RouteData | null;
  weatherData: WeatherData | null;
  isLoading: boolean;
  error: string | null;
  recalculateRoute: () => void;
}

export const useRouteCalculation = ({
  origin,
  destination,
  waypoints = [],
  travelMode,
  routeType
}: UseRouteCalculationProps): UseRouteCalculationReturn => {
  const [routeData, setRouteData] = useState<RouteData | null>(null);
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const calculateRoute = useCallback(async () => {
    if (!origin.trim() || !destination.trim()) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Calculate route
      const request: RouteRequest = {
        origin,
        destination,
        waypoints: waypoints.filter(wp => wp.trim()),
        travelMode,
        routeType
      };

      const route = await RouteService.calculateRoute(request);
      setRouteData(route);

      // Get weather for destination
      try {
        const weather = await WeatherService.getWeatherByLocation(destination);
        setWeatherData(weather);
      } catch (weatherError) {
        console.warn('Weather fetch failed:', weatherError);
        // Don't fail the entire operation for weather
      }

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to calculate route';
      setError(errorMessage);
      setRouteData(null);
    } finally {
      setIsLoading(false);
    }
  }, [origin, destination, waypoints, travelMode, routeType]);

  const recalculateRoute = useCallback(() => {
    calculateRoute();
  }, [calculateRoute]);

  // Auto-calculate when dependencies change
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      calculateRoute();
    }, 500); // Debounce to avoid too many API calls

    return () => clearTimeout(timeoutId);
  }, [calculateRoute]);

  return {
    routeData,
    weatherData,
    isLoading,
    error,
    recalculateRoute
  };
};