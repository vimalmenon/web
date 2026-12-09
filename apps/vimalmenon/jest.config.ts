import type { Config } from 'jest';

import nextJest from 'next/jest.js';

const createJestConfig = nextJest({
  // Provide the path to your Next.js app to load next.config.js and .env files in your test environment
  dir: './',
});

// Add any custom config to be passed to Jest
const config: Config = {
  coverageProvider: 'v8',
  moduleNameMapper: {
    '^@components(.*)$': '<rootDir>/src/components$1',
    '^@contexts(.*)$': '<rootDir>/src/contexts$1',
    '^@data(.*)$': '<rootDir>/src/data$1',
    '^@hooks(.*)$': '<rootDir>/src/hooks$1',
    '^@layouts(.*)$': '<rootDir>/src/layouts$1',
    '^@types$': '<rootDir>/src/types',
    '^@utilities(.*)$': '<rootDir>/src/utilities$1',
    '^@views(.*)$': '<rootDir>/src/views$1',
  },
  testEnvironment: 'jsdom',
  transformIgnorePatterns: ['/node_modules/(?!(@repo/|lucide-react))'],
};

// createJestConfig is exported this way to ensure that next/jest can load the Next.js config which is async
export default createJestConfig(config);
