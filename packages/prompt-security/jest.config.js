/** @type {import('jest').Config} */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>"],
  testMatch: ["**/tests/**/*.test.ts"],
  collectCoverageFrom: ["**/*.ts", "!**/tests/**", "!**/dist/**", "!jest.config.js"],
};
