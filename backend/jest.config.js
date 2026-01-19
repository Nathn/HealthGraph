module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/index.ts',
    // Exclure les fichiers d'infrastructure et scripts
    '!src/config/**',
    '!src/scripts/**',
    '!src/tests/**',
    '!src/api/routes/index.ts',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html', 'cobertura'],
  setupFilesAfterEnv: ['<rootDir>/src/tests/helpers/setup.ts'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  moduleNameMapper: {
    '^@google-cloud/vertexai$': '<rootDir>/src/tests/__mocks__/@google-cloud/vertexai.ts',
  },
  verbose: true,
  testTimeout: 10000,
  // Reporters pour GitLab CI
  reporters: [
    'default',
    ['jest-junit', {
      outputDirectory: 'coverage',
      outputName: 'junit.xml',
      classNameTemplate: '{classname}',
      titleTemplate: '{title}',
      ancestorSeparator: ' › ',
      usePathForSuiteName: true,
    }],
  ],
};
