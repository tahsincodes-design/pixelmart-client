import { api } from "@/lib/api/client";
import { parseDownloadFilename } from "@/features/orders/download-filename";

export { parseDownloadFilename } from "@/features/orders/download-filename";

export async function downloadProduct(
  productId: string,
): Promise<{ blob: Blob; filename: string }> {
  const { blob, headers } = await api.getBlob(
    `/downloads/${encodeURIComponent(productId)}`,
    { authenticated: true },
  );
  return {
    blob,
    filename: parseDownloadFilename(headers.get("Content-Disposition")),
  };
}
