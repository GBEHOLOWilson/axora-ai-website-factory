"use strict";
/**
 * interfaces/index.ts
 *
 * Every service depends on interfaces, never on concrete classes
 * (Dependency Inversion). This makes each piece 100% mockable in tests
 * and lets the orchestrator (AIOutputValidationService) be assembled
 * either manually or via a DI container.
 */
Object.defineProperty(exports, "__esModule", { value: true });
