import type { Config } from 'jest';

import nextJest from 'next/jest.js';

const createJestConfig = nextJest({
  dir: './',
});

const config: Config = {
  coverageProvider: 'v8',
  moduleNameMapper: {
    '^@common(.*)$': '<rootDir>/src/common$1',
    '^@component(.*)$': '<rootDir>/src/component$1',
    '^@constants(.*)$': '<rootDir>/src/constants$1',
    '^@context(.*)$': '<rootDir>/src/context$1',
    '^@data(.*)$': '<rootDir>/src/data$1',
    '^@page(.*)$': '<rootDir>/src/page$1',
    '^@types$': '<rootDir>/src/types',
    '^@utility(.*)$': '<rootDir>/src/utility$1',
  },
  testEnvironment: 'jsdom',
  transformIgnorePatterns: ['/node_modules/(?!(@repo/|lucide-react))'],
};

export default createJestConfig(config);
