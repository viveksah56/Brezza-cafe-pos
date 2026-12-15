import type { AxiosResponse } from "axios";

/**
 * Safely trigger a browser file download from an Axios Blob response,
 * and decode JSON error responses if the server returned an error payload.
 */
export async function downloadBlobResponse(
  response: AxiosResponse<Blob>,
  fallbackFilename: string,
): Promise<void> {
  const blob = response.data;
  const contentType = String(response.headers["content-type"] ?? "");
  if (contentType.includes("application/json")) {
    const text = await blob.text();
    try {
      const parsed = JSON.parse(text) as { message?: string };
      throw new Error(parsed.message || "Failed to generate document");
    } catch (err) {
      if (err instanceof Error && err.message !== "Failed to generate document") {
        throw new Error(err.message, { cause: err });
      }
      throw new Error("Failed to generate document", { cause: err });
    }
  }

  const disposition = String(response.headers["content-disposition"] ?? "");
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  const filename = match?.[1] || fallbackFilename;

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
