function safeFilename(value: string): string {
  const filename = value.replace(/[\\/\u0000-\u001f\u007f]/g, "_").trim();
  return filename === "" || filename === "." || filename === ".."
    ? "download"
    : filename;
}

export function parseDownloadFilename(
  contentDisposition: string | null,
): string {
  if (contentDisposition === null) return "download";

  const encoded = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(contentDisposition)?.[1];
  if (encoded !== undefined) {
    try {
      return safeFilename(decodeURIComponent(encoded.trim()));
    } catch {
      // Fall through to the quoted filename for malformed extended values.
    }
  }

  const quoted = /filename\s*=\s*"((?:\\.|[^"])*)"/i.exec(contentDisposition)?.[1];
  if (quoted !== undefined) {
    return safeFilename(quoted.replace(/\\(["\\])/g, "$1"));
  }

  const plain = /filename\s*=\s*([^;]+)/i.exec(contentDisposition)?.[1];
  return plain === undefined ? "download" : safeFilename(plain.trim());
}
