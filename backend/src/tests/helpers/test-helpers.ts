/**
 * Tests utilitaires et helpers pour les tests
 */

/**
 * Génère des données mock pour les tests de qualité de l'air
 */
export const mockAirQualityData = {
  waqi: {
    status: 'ok' as const,
    data: {
      aqi: 50,
      idx: 123,
      attributions: [
        {
          url: 'https://example.com',
          name: 'Test Station',
        },
      ],
      city: {
        geo: [48.8566, 2.3522] as [number, number],
        name: 'Paris',
        url: 'https://example.com/paris',
      },
      dominentpol: 'pm25',
      iaqi: {
        pm25: { v: 12 },
        pm10: { v: 20 },
        o3: { v: 30 },
      },
      time: {
        s: '2025-10-12 12:00:00',
        tz: '+02:00',
        v: 1697097600,
      },
    },
  } as const,
  openaq: {
    location: 'Paris',
    city: 'Paris',
    country: 'FR',
    coordinates: { latitude: 48.8566, longitude: 2.3522 },
    measurements: [
      {
        parameter: 'pm25',
        value: 12.5,
        lastUpdated: '2025-10-12T12:00:00Z',
        unit: 'µg/m³',
      },
      {
        parameter: 'pm10',
        value: 20.0,
        lastUpdated: '2025-10-12T12:00:00Z',
        unit: 'µg/m³',
      },
    ],
  },
};

/**
 * Génère des données mock pour les tests météo
 */
export const mockWeatherData = {
  current: {
    coord: { lon: 2.3522, lat: 48.8566 },
    weather: [
      {
        id: 800,
        main: 'Clear',
        description: 'clear sky',
        icon: '01d',
      },
    ],
    base: 'stations',
    main: {
      temp: 20.5,
      feels_like: 19.8,
      temp_min: 18.0,
      temp_max: 22.0,
      pressure: 1013,
      humidity: 65,
      sea_level: 1013,
      grnd_level: 1013,
    },
    visibility: 10000,
    wind: {
      speed: 3.5,
      deg: 180,
      gust: 5.0,
    },
    clouds: {
      all: 0,
    },
    dt: 1697097600,
    sys: {
      type: 1,
      id: 123,
      country: 'FR',
      sunrise: 1697084000,
      sunset: 1697126400,
    },
    timezone: 7200,
    id: 2988507,
    name: 'Paris',
    cod: 200,
  },
  forecast: {
    cod: '200',
    message: 0,
    cnt: 2,
    list: [
      {
        dt: 1697097600,
        main: {
          temp: 20.5,
          feels_like: 19.8,
          temp_min: 18.0,
          temp_max: 22.0,
          pressure: 1013,
          sea_level: 1013,
          grnd_level: 1013,
          humidity: 65,
          temp_kf: 0,
        },
        weather: [
          {
            id: 800,
            main: 'Clear',
            description: 'clear sky',
            icon: '01d',
          },
        ],
        clouds: {
          all: 0,
        },
        wind: {
          speed: 3.5,
          deg: 180,
          gust: 5.0,
        },
        visibility: 10000,
        pop: 0,
        sys: {
          pod: 'd',
        },
        dt_txt: '2025-10-12 12:00:00',
      },
      {
        dt: 1697108400,
        main: {
          temp: 18.5,
          feels_like: 17.8,
          temp_min: 16.0,
          temp_max: 20.0,
          pressure: 1013,
          sea_level: 1013,
          grnd_level: 1013,
          humidity: 70,
          temp_kf: 0,
        },
        weather: [
          {
            id: 801,
            main: 'Clouds',
            description: 'few clouds',
            icon: '02d',
          },
        ],
        clouds: {
          all: 20,
        },
        wind: {
          speed: 3.0,
          deg: 190,
          gust: 4.5,
        },
        visibility: 10000,
        pop: 0,
        sys: {
          pod: 'd',
        },
        dt_txt: '2025-10-12 15:00:00',
      },
    ],
    city: {
      id: 2988507,
      name: 'Paris',
      coord: { lat: 48.8566, lon: 2.3522 },
      country: 'FR',
      population: 2000000,
      timezone: 7200,
      sunrise: 1697084000,
      sunset: 1697126400,
    },
  },
};

/**
 * Génère des données mock pour les recherches
 */
export const mockSearchResults = {
  waqi: {
    status: 'ok' as const,
    data: [
      {
        uid: 123,
        aqi: '50',
        time: {
          tz: '+02:00',
          stime: '2025-10-12 12:00:00',
          vtime: 1697097600,
        },
        station: {
          name: 'Paris Centre',
          geo: [48.8566, 2.3522] as [number, number],
          url: 'https://example.com/paris-centre',
        },
      },
      {
        uid: 124,
        aqi: '45',
        time: {
          tz: '+02:00',
          stime: '2025-10-12 12:00:00',
          vtime: 1697097600,
        },
        station: {
          name: 'Paris Nord',
          geo: [48.8848, 2.3448] as [number, number],
          url: 'https://example.com/paris-nord',
        },
      },
    ],
  } as const,
  openaq: [
    {
      id: 1,
      name: 'Paris Centre',
      city: 'Paris',
      country: 'FR',
      coordinates: { latitude: 48.8566, longitude: 2.3522 },
    },
    {
      id: 2,
      name: 'Paris Nord',
      city: 'Paris',
      country: 'FR',
      coordinates: { latitude: 48.8848, longitude: 2.3448 },
    },
  ],
};

/**
 * Vérifie si une réponse API a le format attendu
 */
export const validateApiResponse = (body: any, expectedKeys: string[]): boolean => {
  return expectedKeys.every(key => key in body);
};

/**
 * Crée un mock pour Express Request
 */
export const mockRequest = (options: any = {}) => ({
  query: {},
  params: {},
  body: {},
  headers: {},
  ...options,
});

/**
 * Crée un mock pour Express Response
 */
export const mockResponse = () => {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  return res;
};

/**
 * Attend un délai (utile pour les tests asynchrones)
 */
export const delay = (ms: number): Promise<void> =>
  new Promise(resolve => setTimeout(resolve, ms));
