function validateUrl(url) {
  if (!url || typeof url !== "string") {
    const e = new Error("URL is required");
    e.status = 422;
    throw e;
  }
  if (url.length > 2048) {
    const e = new Error("URL must be 1-2048 chars");
    e.status = 422;
    throw e;
  }
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    const e = new Error("Invalid URL");
    e.status = 422;
    throw e;
  }
  if (!["http:", "https:"].includes(parsed.protocol)) {
    const e = new Error("Only http/https URLs allowed");
    e.status = 422;
    throw e;
  }
  return url;
}

module.exports = { validateUrl };
