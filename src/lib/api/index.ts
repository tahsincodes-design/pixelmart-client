export {
  api,
  ApiClient,
  type ApiClientOptions,
  type ApiRequestOptions,
  type PaginationMeta,
} from "./client";
export {
  ApiError,
  isApiError,
  type ApiErrorCode,
  type ApiErrorDetail,
  type ApiErrorOptions,
} from "./errors";
export { getHealth, type HealthStatus } from "./health";
export {
  CATALOG_PAGE_SIZE,
  CATEGORIES_PAGE_SIZE,
  getPublicCategories,
  getPublicProduct,
  getPublicProducts,
} from "./catalog";
export {
  searchCatalogWithAi,
  type AiRequestOptions,
  type SearchCatalogWithAiInput,
} from "./ai";
export {
  archiveSellerProduct,
  createSellerCategory,
  createSellerProduct,
  getSellerProduct,
  getSellerProducts,
  submitSellerProduct,
  unpublishSellerProduct,
  updateSellerProduct,
  type CreateSellerCategoryInput,
} from "./seller";
export {
  getOrder,
  getOrders,
  getOrderStatus,
  reconcileOrderPayment,
  type OrderListQuery,
} from "./orders";
export { downloadProduct, parseDownloadFilename } from "./downloads";
export {
  cancelSellerSubscription,
  confirmSellerSubscription,
  createSellerSubscriptionCheckout,
  getSellerSubscription,
  type PaidSubscriptionPlan,
  type SellerSubscriptionOverview,
  type SubscriptionPlanKey,
} from "./subscriptions";
