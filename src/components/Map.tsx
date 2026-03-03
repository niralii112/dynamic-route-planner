import React, { useEffect, useRef, useState } from 'react';
import { GoogleMap, LoadScript, DirectionsRenderer } from '@react-google-maps/api';
import { RouteData } from '../services/routeService';

interface MapProps {
  waypoints: Array<{ location: string }>;
  travelMode: 'walking' | 'cycling' | 'driving';
  routeData: RouteData | null;
  isLoading: boolean;
  onRouteUpdate?: (route: RouteData) => void;
}

const containerStyle = {
  width: '100%',
  height: '100%',
  minHeight: '400px',
  borderRadius: '0.5rem'
};

const defaultCenter = {
  lat: 20.5937,
  lng: 78.9629
};

const travelModeMapping = {
  walking: 'WALKING',
  cycling: 'BICYCLING',
  driving: 'DRIVING'
};

const libraries = ["places", "geometry"] as const;

export const Map: React.FC<MapProps> = ({ waypoints, travelMode, routeData, isLoading, onRouteUpdate }) => {
  const [directions, setDirections] = useState<google.maps.DirectionsResult | null>(null);
  const [mapLoadError, setMapLoadError] = useState<string | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  // Update directions when routeData changes
  useEffect(() => {
    if (routeData && routeData.geometry.length > 0) {
      // Create directions result from route data
      const directionsService = new google.maps.DirectionsService();
      const validWaypoints = waypoints.filter(wp => wp.location.trim());
      
      if (validWaypoints.length >= 2) {
        const origin = validWaypoints[0].location;
        const destination = validWaypoints[validWaypoints.length - 1].location;
        const middleWaypoints = validWaypoints.slice(1, -1).map(wp => ({
          location: wp.location,
          stopover: true
        }));

        directionsService.route({
          origin,
          destination,
          waypoints: middleWaypoints,
          travelMode: google.maps.TravelMode[travelModeMapping[travelMode] as keyof typeof google.maps.TravelMode],
          optimizeWaypoints: true
        }).then(result => {
          if (result.status === 'OK') {
            setDirections(result);
            if (mapRef.current && result.routes[0]?.bounds) {
              mapRef.current.fitBounds(result.routes[0].bounds);
            }
          }
        }).catch(error => {
          console.error('Directions error:', error);
        });
      }
    } else {
      setDirections(null);
    }
  }, [routeData, waypoints, travelMode]);

  const onLoad = (map: google.maps.Map) => {
    mapRef.current = map;
  };

  const onLoadError = (error: Error) => {
    console.error('Google Maps load error:', error);
    setMapLoadError('Unable to load Google Maps. Please check your API key configuration or try refreshing the page.');
  };

  if (mapLoadError) {
    return (
      <div className="relative w-full h-full flex items-center justify-center bg-gray-100 rounded-lg">
        <div className="text-center p-8">
          <div className="text-red-500 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 15.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Map Unavailable</h3>
          <p className="text-gray-600 mb-4">{mapLoadError}</p>
          <button
            onClick={() => {
              setMapLoadError(null);
              window.location.reload();
            }}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <LoadScript 
      googleMapsApiKey={apiKey}
      libraries={libraries}
      onError={onLoadError}
    >
      <div className="relative w-full h-full">
        <GoogleMap
          mapContainerStyle={containerStyle}
          center={defaultCenter}
          zoom={5}
          onLoad={onLoad}
          options={{
            styles: [
              {
                featureType: 'poi',
                elementType: 'labels',
                stylers: [{ visibility: 'off' }]
              }
            ],
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false
          }}
        >
          {directions && (
            <DirectionsRenderer
              directions={directions}
              options={{
                suppressMarkers: false,
                polylineOptions: {
                  strokeColor: '#10b981',
                  strokeWeight: 6,
                  strokeOpacity: 0.8
                }
              }}
            />
          )}
        </GoogleMap>
        {isLoading && (
          <div className="absolute bottom-4 left-4 bg-blue-50 text-blue-600 px-4 py-2 rounded-lg shadow-lg">
            Calculating route...
          </div>
        )}
      </div>
    </LoadScript>
  );
};