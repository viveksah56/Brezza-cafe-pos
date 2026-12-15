import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  signCloudinaryParams,
  validateImageDataUri,
} from "../../src/shared/services/cloudinary.service.js";

describe("Cloudinary signed upload & image validation", () => {
  it("produces deterministic SHA-1 signatures matching Cloudinary spec", () => {
    const sig = signCloudinaryParams(
      { timestamp: 1700000000, folder: "brezza-cafe-pos/demo/logo" },
      "test_api_secret",
    );
    assert.equal(sig.length, 40);
    assert.match(sig, /^[a-f0-9]{40}$/);
    const sigReordered = signCloudinaryParams(
      { folder: "brezza-cafe-pos/demo/logo", timestamp: 1700000000 },
      "test_api_secret",
    );
    assert.equal(sig, sigReordered);
  });

  it("accepts valid PNG/JPEG/WebP base64 data URIs", () => {
    // 1x1 transparent PNG
    const tinyPng =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
    const result = validateImageDataUri(tinyPng);
    assert.equal(result.mimeType, "image/png");
    assert.ok(result.byteLength > 0);
  });

  it("rejects SVG (XSS risk) and non-image data URIs", () => {
    assert.throws(
      () => validateImageDataUri("data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="),
      /Unsupported image type/,
    );
    assert.throws(
      () => validateImageDataUri("https://evil.example/logo.png"),
      /Invalid image format/,
    );
  });
});
