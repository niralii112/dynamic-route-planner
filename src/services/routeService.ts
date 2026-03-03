import axios from 'axios';

export interface RouteData {
  distance: number; // in meters
  duration: number; // in seconds
  geometry: google.maps.LatLngLiteral[];
  co2Emissions: number; // in kg
  co2Saved: number; // in kg (compared to driving)
  polyline: string;
}

export interface RouteRequest {
  origin: string;
  destination: string;
  waypoints?: string[];
  travelMode: 'WALKING' | 'CYCLING' | 'DRIVING';
  routeType: 'eco' | 'fitness' | 'explore';
}

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

export class RouteService {
  // CO2 emissions in kg per km
  private static readonly CO2_EMISSIONS = {
    WALKING: 0,
    CYCLING: 0,
    DRIVING: 0.15 // Average 150g CO2 per km for cars
  };

  static async calculateRoute(request: RouteRequest): Promise<RouteData> {
    if (!GOOGLE_MAPS_API_KEY) {
      throw new Error('Google Maps API key not configured');
    }

    try {
      const directionsService = new google.maps.DirectionsService();
      
      // Build waypoints array
      const waypoints = request.waypoints?.map(location => ({
        location,
        stopover: true
      })) || [];

      // Adjust travel mode based on route type
      let travelMode = request.travelMode;
      if (request.routeType === 'eco' && request.travelMode === 'DRIVING') {
        // For eco routes, prefer cycling or walking when possible
        travelMode = 'CYCLING';
      }

      const directionsRequest: google.maps.DirectionsRequest = {
        origin: request.origin,
        destination: request.destination,
        waypoints,
        travelMode: google.maps.TravelMode[travelMode],
        optimizeWaypoints: request.routeType === 'eco', // Optimize for eco routes
        avoidHighways: request.routeType === 'eco',
        avoidTolls: request.routeType === 'eco'
      };

      const result = await directionsService.route(directionsRequest);

      if (result.status !== 'OK') {
        throw new Error(`Directions API error: ${result.status}`);
      }

      const route = result.routes[0];
      const totalDistance = route.legs.reduce((sum, leg) => sum + (leg.distance?.value || 0), 0);
      const totalDuration = route.legs.reduce((sum, leg) => sum + (leg.duration?.value || 0), 0);

      // Calculate CO2 emissions
      const distanceInKm = totalDistance / 1000;
      const co2Emissions = distanceInKm * this.CO2_EMISSIONS[request.travelMode];
      const drivingEmissions = distanceInKm * this.CO2_EMISSIONS.DRIVING;
      const co2Saved = Math.max(0, drivingEmissions - co2Emissions);

      // Extract geometry points
      const geometry: google.maps.LatLngLiteral[] = [];
      route.legs.forEach(leg => {
        leg.steps.forEach(step => {
          step.path.forEach(point => {
            geometry.push({
              lat: point.lat(),
              lng: point.lng()
            });
          });
        });
      });

      return {
        distance: totalDistance,
        duration: totalDuration,
        geometry,
        co2Emissions,
        co2Saved,
        polyline: route.overview_polyline
      };

    } catch (error) {
      console.error('Route calculation error:', error);
      throw error;
    }
  }

  static async calculateAlternativeRoutes(request: RouteRequest): Promise<RouteData[]> {
    const routes: RouteData[] = [];
    
    try {
      // Calculate routes for different travel modes
      const modes: ('WALKING' | 'CYCLING' | 'DRIVING')[] = ['WALKING', 'CYCLING', 'DRIVING'];
      
      for (const mode of modes) {
        try {
          const routeData = await this.calculateRoute({
            ...request,
            travelMode: mode
          });
          routes.push(routeData);
        } catch (error) {
          console.warn(`Failed to calculate route for ${mode}:`, error);
        }
      }
    } catch (error) {
      console.error('Alternative routes calculation error:', error);
    }

    return routes;
  }

  static formatDistance(meters: number): string {
    if (meters < 1000) {
      return `${Math.round(meters)} m`;
    }
    return `${(meters / 1000).toFixed(1)} km`;
  }

  static formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  }

  static formatCO2(kg: number): string {
    if (kg < 1) {
      return `${Math.round(kg * 1000)}g`;
    }
    return `${kg.toFixed(1)}kg`;
  }
}