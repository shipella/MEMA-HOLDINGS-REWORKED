/**
 * Canonical re-export — keeps `@/components/coverage-checker` working
 * while the implementation lives in `@/components/fibre/coverage-checker`.
 */
export {
  CoverageChecker,
  default,
  type CoverageCheckerProps,
  type CoverageLang,
} from "./fibre/coverage-checker";
