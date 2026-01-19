// backend/src/tests/agents/environmental-monitor.test.ts
import { EnvironmentalMonitor, monitorEnvironment } from '../../agents/environmental-monitor';
import { OpenWeatherService } from '../../services/environment/openweather.service';
import { WAQIService } from '../../services/environment/waqi.service';

// Mock des services
jest.mock('../../services/environment/openweather.service');
jest.mock('../../services/environment/waqi.service');
jest.mock('@google-cloud/vertexai');

describe('EnvironmentalMonitor', () => {
  let mockOpenWeatherService: jest.Mocked<OpenWeatherService>;
  let mockWAQIService: jest.Mocked<WAQIService>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup environment variables
    process.env.GCP_PROJECT_ID = 'test-project';
    process.env.GCP_LOCATION = 'us-central1';
    process.env.OPENWEATHER_API_KEY = 'test-openweather-key';
    process.env.WAQI_API_KEY = 'test-waqi-key';

    // Mock OpenWeatherService
    mockOpenWeatherService = {
      getCurrentWeather: jest.fn().mockResolvedValue({
        main: {
          temp: 25,
          humidity: 60
        },
        weather: [{ description: 'Clear sky' }]
      }),
      getCurrentWeatherByCoords: jest.fn().mockResolvedValue({
        main: {
          temp: 25,
          humidity: 60
        },
        weather: [{ description: 'Clear sky' }]
      })
    } as any;

    // Mock WAQIService
    mockWAQIService = {
      getAirQuality: jest.fn().mockResolvedValue({
        data: {
          aqi: 75,
          iaqi: {
            pm25: { v: 35 },
            pm10: { v: 50 },
            o3: { v: 20 },
            no2: { v: 15 }
          }
        }
      }),
      getAirQualityByCoords: jest.fn().mockResolvedValue({
        data: {
          aqi: 75,
          iaqi: {
            pm25: { v: 35 },
            pm10: { v: 50 },
            o3: { v: 20 },
            no2: { v: 15 }
          }
        }
      })
    } as any;

    // Mock constructors
    (OpenWeatherService as jest.MockedClass<typeof OpenWeatherService>).mockImplementation(() => mockOpenWeatherService);
    (WAQIService as jest.MockedClass<typeof WAQIService>).mockImplementation(() => mockWAQIService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Constructor', () => {
    it('should throw error if OPENWEATHER_API_KEY is missing', () => {
      delete process.env.OPENWEATHER_API_KEY;
      
      expect(() => new EnvironmentalMonitor()).toThrow('OPENWEATHER_API_KEY is required');
    });

    it('should throw error if WAQI_API_KEY is missing', () => {
      delete process.env.WAQI_API_KEY;
      
      expect(() => new EnvironmentalMonitor()).toThrow('WAQI_API_KEY is required');
    });

    it('should initialize successfully with valid API keys', () => {
      expect(() => new EnvironmentalMonitor()).not.toThrow();
    });
  });

  describe('monitor()', () => {
    it('should monitor environment with location name', async () => {
      const result = await monitorEnvironment({
        location: 'Nice'
      });

      expect(result).toBeDefined();
      expect(result.location).toBe('Nice');
      expect(result.currentConditions).toBeDefined();
      expect(result.currentConditions.aqi).toBe(75);
      expect(result.currentConditions.temperature).toBe(25);
      expect(result.alerts).toBeDefined();
      expect(Array.isArray(result.alerts)).toBe(true);
      expect(mockOpenWeatherService.getCurrentWeather).toHaveBeenCalledWith('Nice');
      expect(mockWAQIService.getAirQuality).toHaveBeenCalledWith('Nice');
    });

    it('should monitor environment with coordinates', async () => {
      const result = await monitorEnvironment({
        location: 'Nice',
        latitude: 43.7102,
        longitude: 7.2620
      });

      expect(result).toBeDefined();
      expect(result.coordinates).toEqual({
        latitude: 43.7102,
        longitude: 7.2620
      });
      expect(mockOpenWeatherService.getCurrentWeatherByCoords).toHaveBeenCalledWith(43.7102, 7.2620);
      expect(mockWAQIService.getAirQualityByCoords).toHaveBeenCalledWith(43.7102, 7.2620);
    });

    it('should detect high AQI alert', async () => {
      mockWAQIService.getAirQuality.mockResolvedValue({
        data: {
          aqi: 180,
          iaqi: {}
        }
      } as any);

      const result = await monitorEnvironment({
        location: 'Nice'
      });

      expect(result.alerts.length).toBeGreaterThan(0);
      const aqiAlert = result.alerts.find(a => a.type === 'air_quality');
      expect(aqiAlert).toBeDefined();
      expect(aqiAlert?.severity).toBe('high');
    });

    it('should detect extreme temperature alert', async () => {
      mockOpenWeatherService.getCurrentWeather.mockResolvedValue({
        main: {
          temp: 38,
          humidity: 40
        },
        weather: [{ description: 'Hot' }]
      } as any);

      const result = await monitorEnvironment({
        location: 'Nice'
      });

      const tempAlert = result.alerts.find(a => a.type === 'temperature');
      expect(tempAlert).toBeDefined();
      expect(tempAlert?.severity).toBe('high');
    });

    it('should use custom thresholds', async () => {
      const result = await monitorEnvironment({
        location: 'Nice',
        userThresholds: {
          aqiMax: 50,
          temperatureMax: 25
        }
      });

      // Avec ces seuils bas, des alertes devraient être déclenchées
      expect(result.alerts.length).toBeGreaterThan(0);
    });

    it('should handle API errors gracefully', async () => {
      mockOpenWeatherService.getCurrentWeather.mockRejectedValue(new Error('API Error'));
      mockWAQIService.getAirQuality.mockRejectedValue(new Error('API Error'));

      // Should not throw, should use default values
      const result = await monitorEnvironment({
        location: 'Nice'
      });

      expect(result).toBeDefined();
      expect(result.currentConditions.aqi).toBe(50); // default value
      expect(result.currentConditions.temperature).toBe(20); // default value
    });

    it('should assess health impact correctly', async () => {
      mockWAQIService.getAirQuality.mockResolvedValue({
        data: {
          aqi: 180,
          iaqi: {}
        }
      } as any);

      const result = await monitorEnvironment({
        location: 'Nice'
      });

      expect(result.healthImpact).toBeDefined();
      expect(result.healthImpact.riskLevel).toBe('high');
      expect(result.healthImpact.affectedGroups).toContain('Personnes asthmatiques');
      expect(result.healthImpact.symptoms.length).toBeGreaterThan(0);
    });

    it('should detect critical AQI alert (>200)', async () => {
      mockWAQIService.getAirQuality.mockResolvedValue({
        data: {
          aqi: 250,
          iaqi: {}
        }
      } as any);

      const result = await monitorEnvironment({
        location: 'Nice'
      });

      const aqiAlert = result.alerts.find(a => a.type === 'air_quality');
      expect(aqiAlert).toBeDefined();
      expect(aqiAlert?.severity).toBe('critical');
      expect(result.healthImpact.riskLevel).toBe('critical');
    });

    it('should detect high pollen alert', async () => {
      // Mock Math.random to ensure pollen > 7 for affectedGroups
      const originalRandom = Math.random;
      Math.random = jest.fn(() => 0.9); // Will give pollen = 7 + 0.9*3 = 9.7

      mockOpenWeatherService.getCurrentWeather.mockResolvedValue({
        main: {
          temp: 20, // Temperature favorable to high pollen
          humidity: 45
        },
        weather: [{ description: 'Clear sky' }]
      } as any);

      const result = await monitorEnvironment({
        location: 'Nice',
        userThresholds: {
          pollenMax: 0 // Very low threshold to always trigger alert
        }
      });

      // Restore Math.random
      Math.random = originalRandom;

      // With very low threshold, pollen alert should always be triggered
      const pollenAlert = result.alerts.find(a => a.type === 'pollen');
      expect(pollenAlert).toBeDefined();
      expect(pollenAlert?.severity).toMatch(/medium|high/);
      expect(result.healthImpact.affectedGroups).toContain('Personnes allergiques');
    });

    it('should detect low temperature alert', async () => {
      mockOpenWeatherService.getCurrentWeather.mockResolvedValue({
        main: {
          temp: 3,
          humidity: 70
        },
        weather: [{ description: 'Cold' }]
      } as any);

      const result = await monitorEnvironment({
        location: 'Nice'
      });

      const tempAlert = result.alerts.find(a => a.type === 'temperature' && a.currentValue < 5);
      expect(tempAlert).toBeDefined();
      expect(tempAlert?.severity).toBe('medium');
      expect(result.healthImpact.affectedGroups).toContain('Personnes âgées');
    });

    it('should detect critical low temperature alert (<0°C)', async () => {
      mockOpenWeatherService.getCurrentWeather.mockResolvedValue({
        main: {
          temp: -5,
          humidity: 80
        },
        weather: [{ description: 'Freezing' }]
      } as any);

      const result = await monitorEnvironment({
        location: 'Nice'
      });

      const tempAlert = result.alerts.find(a => a.type === 'temperature' && a.currentValue < 0);
      expect(tempAlert).toBeDefined();
      expect(tempAlert?.severity).toBe('high');
      expect(result.healthImpact.symptoms).toContain('Hypothermie');
    });

    it('should detect critical high temperature alert (>40°C)', async () => {
      mockOpenWeatherService.getCurrentWeather.mockResolvedValue({
        main: {
          temp: 42,
          humidity: 30
        },
        weather: [{ description: 'Extreme heat' }]
      } as any);

      const result = await monitorEnvironment({
        location: 'Nice'
      });

      const tempAlert = result.alerts.find(a => a.type === 'temperature' && a.currentValue > 40);
      expect(tempAlert).toBeDefined();
      expect(tempAlert?.severity).toBe('critical');
      expect(result.healthImpact.symptoms).toContain('Coup de chaleur');
    });

    it('should detect combined alert (AQI + extreme temperature)', async () => {
      mockWAQIService.getAirQuality.mockResolvedValue({
        data: {
          aqi: 120,
          iaqi: {}
        }
      } as any);

      mockOpenWeatherService.getCurrentWeather.mockResolvedValue({
        main: {
          temp: 35,
          humidity: 40
        },
        weather: [{ description: 'Hot and polluted' }]
      } as any);

      const result = await monitorEnvironment({
        location: 'Nice'
      });

      const combinedAlert = result.alerts.find(a => a.type === 'combined');
      expect(combinedAlert).toBeDefined();
      expect(combinedAlert?.severity).toBe('high');
    });

    it('should handle API errors for coordinates-based queries', async () => {
      mockOpenWeatherService.getCurrentWeatherByCoords.mockRejectedValue(new Error('API Error'));
      mockWAQIService.getAirQualityByCoords.mockRejectedValue(new Error('API Error'));

      const result = await monitorEnvironment({
        location: 'Nice',
        latitude: 43.7102,
        longitude: 7.2620
      });

      expect(result).toBeDefined();
      expect(result.currentConditions.aqi).toBe(50);
      expect(result.currentConditions.temperature).toBe(20);
    });

    it('should handle pollutants data when available', async () => {
      mockWAQIService.getAirQuality.mockResolvedValue({
        data: {
          aqi: 75,
          iaqi: {
            pm25: { v: 35 },
            pm10: { v: 50 },
            o3: { v: 20 },
            no2: { v: 15 }
          }
        }
      } as any);

      const result = await monitorEnvironment({
        location: 'Nice'
      });

      expect(result.currentConditions.pollutants).toBeDefined();
      expect(result.currentConditions.pollutants?.pm25).toBe(35);
      expect(result.currentConditions.pollutants?.pm10).toBe(50);
      expect(result.currentConditions.pollutants?.o3).toBe(20);
      expect(result.currentConditions.pollutants?.no2).toBe(15);
    });

    it('should not include pollutants when not available', async () => {
      mockWAQIService.getAirQuality.mockResolvedValue({
        data: {
          aqi: 75,
          iaqi: null // No iaqi data at all
        }
      } as any);

      const result = await monitorEnvironment({
        location: 'Nice'
      });

      // When iaqi is null/undefined/empty, pollutants should be undefined
      // because no pollutant keys are extracted
      expect(result.currentConditions.pollutants).toBeUndefined();
    });

    it('should throw error when monitor fails', async () => {
      mockOpenWeatherService.getCurrentWeather.mockImplementation(() => {
        throw new Error('Critical failure');
      });

      await expect(monitorEnvironment({
        location: 'Nice'
      })).rejects.toThrow('Failed to monitor environment');
    });

    it('should provide AI analysis with default actions on AI error', async () => {
      // Force AI error by not mocking generateContent properly
      const result = await monitorEnvironment({
        location: 'Nice',
        userThresholds: {
          aqiMax: 50 // Trigger alert
        }
      });

      expect(result.aiAnalysis).toBeDefined();
      expect(result.aiAnalysis.preventiveActions).toBeDefined();
      expect(Array.isArray(result.aiAnalysis.preventiveActions)).toBe(true);
    });
  });
});
