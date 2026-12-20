/**
 * Pagination sizes from the public catalog contract. Kept in a dependency-free
 * module so URL-state helpers and tests can import them without the API client.
 */

/** Catalog page size from the public API contract (default and used here). */
export const CATALOG_PAGE_SIZE = 24;
/** Maximum allowed page size, used to load all active public categories. */
export const CATEGORIES_PAGE_SIZE = 100;
