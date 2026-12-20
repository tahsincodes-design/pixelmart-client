import assert from "node:assert/strict";
import test from "node:test";
import { parseDownloadFilename } from "../../features/orders/download-filename.ts";

test("prefers a UTF-8 extended download filename", () => {
  assert.equal(
    parseDownloadFilename(
      `attachment; filename="guide.pdf"; filename*=UTF-8''r%C3%A9sum%C3%A9.pdf`,
    ),
    "résumé.pdf",
  );
});

test("uses a quoted fallback and removes path separators", () => {
  assert.equal(
    parseDownloadFilename(`attachment; filename="..\\secret.pdf"`),
    ".._secret.pdf",
  );
  assert.equal(
    parseDownloadFilename(`attachment; filename*=UTF-8''%2Fetc%2Fpasswd`),
    "_etc_passwd",
  );
});

test("falls back safely when the server omits or malforms a filename", () => {
  assert.equal(parseDownloadFilename(null), "download");
  assert.equal(
    parseDownloadFilename(`attachment; filename*=UTF-8''%E0%A4%A; filename="safe.zip"`),
    "safe.zip",
  );
});
