import axios from 'axios';

export interface WeatherData {
  temp: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  icon: string;
  description: string;
}

const OPENWEATHER_API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY;
const OPENWEATHER_BASE_URL = 'https://api.openweathermap.org/data/2.5';

export class WeatherService {
  static async getWeatherByCoordinates(lat: number, lng: number): Promise<WeatherData> {
    if (!OPENWEATHER_API_KEY) {
      throw new Error('OpenWeather API key not configured');
    }

    try {
      const response = await axios.get(`${OPENWEATHER_BASE_URL}/weather`, {
        params: {
          lat,
          lon: lng,
          appid: OPENWEATHER_API_KEY,
          units: 'metric'
        }
      });

      const data = response.data;
      
      return {
        temp: Math.round(data.main.temp),
        condition: this.mapWeatherCondition(data.weather[0].main),
        humidity: data.main.humidity,
        windSpeed: Math.round(data.wind?.speed * 3.6 || 0), // Convert m/s to km/h
        icon: data.weather[0].icon,
        description: data.weather[0].description
      };
    } catch (error) {
      console.error('Weather API error:', error);
      // Fallback to default weather
      return {
        temp: 22,
        condition: 'sunny',
        humidity: 65,
        windSpeed: 12,
        icon: '01d',
        description: 'clear sky'
      };
    }
  }

  static async getWeatherByLocation(location: string): Promise<WeatherData> {
    if (!OPENWEATHER_API_KEY) {
      throw new Error('OpenWeather API key not configured');
    }

    try {
      const response = await axios.get(`${OPENWEATHER_BASE_URL}/weather`, {
        params: {
          q: location,
          appid: OPENWEATHER_API_KEY,
          units: 'metric'
        }
      });

      const data = response.data;
      
      return {
        temp: Math.round(data.main.temp),
        condition: this.mapWeatherCondition(data.weather[0].main),
        humidity: data.main.humidity,
        windSpeed: Math.round(data.wind?.speed * 3.6 || 0),
        icon: data.weather[0].icon,
        description: data.weather[0].description
      };
    } catch (error) {
      console.error('Weather API error:', error);
      // Fallback to default weather
      return {
        temp: 22,
        condition: 'sunny',
        humidity: 65,
        windSpeed: 12,
        icon: '01d',
        description: 'clear sky'
      };
    }
  }

  private static mapWeatherCondition(condition: string): string {
    const conditionMap: { [key: string]: string } = {
      'Clear': 'sunny',
      'Clouds': 'cloudy',
      'Rain': 'rainy',
      'Drizzle': 'rainy',
      'Thunderstorm': 'rainy',
      'Snow': 'snowy',
      'Mist': 'cloudy',
      'Fog': 'cloudy',
      'Haze': 'cloudy'
    };

    return conditionMap[condition] || 'sunny';
  }
}