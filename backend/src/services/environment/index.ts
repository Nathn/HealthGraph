export { OpenWeatherService } from './openweather.service';
export { WAQIService } from './waqi.service';
export { default as OpenAQService } from './openaq.service';

export type {
  CurrentWeatherResponse,
  ForecastResponse
} from './openweather.service';

export type {
  AirQualityResponse as WAQIAirQualityResponse,
  SearchResponse,
  AQICategory
} from './waqi.service';

export type {
  OpenAQLocation,
  OpenAQMeasurement,
  AirQualityData as OpenAQAirQualityData
} from './openaq.service';
