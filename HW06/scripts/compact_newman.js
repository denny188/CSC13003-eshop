/**
 * Compacts raw Newman JSON reporter output into a lean, lossless-metadata JSON file
 * preserving full URL query strings (url.query), true primary item.request metadata
 * (unaffected by Newman 6.x pm.sendRequest execution aliasing), X-Student-Id headers,
 * response previews, and assertion results.
 *
 * Usage:
 *   node HW06/scripts/compact_newman.js <raw.json> <compact.json> [baseUrl]
 */
const fs = require("fs");
const path = require("path");

function serializeUrl(u, baseUrl = "http://localhost:3000") {
  if (!u) return "";
  if (typeof u === "string") return u.replace(/\{\{baseUrl\}\}/g, baseUrl);
  const hostArr = Array.isArray(u.host) ? u.host : u.host ? [u.host] : [];
  const hostJoined = hostArr.join(".");
  const pathPart = Array.isArray(u.path) && u.path.length ? "/" + u.path.join("/") : "";
  const qArr = (u.query || []).filter((q) => !q.disabled && q.key !== undefined);
  const qs = qArr.length
    ? "?" + qArr.map((q) => (q.value !== undefined && q.value !== null ? `${q.key}=${q.value}` : q.key)).join("&")
    : "";

  if (hostJoined === "{{baseUrl}}" || hostJoined.startsWith("{{baseUrl}}")) {
    return `${baseUrl.replace(/\/$/, "")}${pathPart}${qs}`;
  }
  const proto = u.protocol || "http";
  const port = u.port ? `:${u.port}` : "";
  return `${proto}://${hostJoined}${port}${pathPart}${qs}`;
}

function redactAuthHeader(h) {
  if (h.key && h.key.toLowerCase() === "authorization" && typeof h.value === "string" && h.value.startsWith("Bearer eyJ")) {
    return { key: h.key, value: h.value.slice(0, 26) + "..." };
  }
  return { key: h.key, value: h.value };
}

function normalizeForCompare(urlStr) {
  try {
    return decodeURIComponent(urlStr);
  } catch {
    return urlStr;
  }
}

function compactNewman(rawPath, outPath, baseUrl = "http://localhost:3000") {
  const raw = JSON.parse(fs.readFileSync(rawPath, "utf8"));
  const executions = (raw.run.executions || []).map((e) => {
    const execReq = e.request || {};
    const itemReq = (e.item && e.item.request) || execReq;
    const wireMethod = execReq.method || "GET";
    const wireUrl = serializeUrl(execReq.url, baseUrl);
    const primaryMethod = itemReq.method || wireMethod;
    const primaryUrl = serializeUrl(itemReq.url, baseUrl);
    const isSubReqOverride =
      primaryMethod !== wireMethod || normalizeForCompare(primaryUrl) !== normalizeForCompare(wireUrl);

    const headers = (execReq.header || [])
      .filter((h) => !h.disabled)
      .map(redactAuthHeader);

    let response = null;
    if (e.response) {
      const respHeaders = e.response.header || [];
      const ctObj = respHeaders.find((h) => h.key && h.key.toLowerCase() === "content-type");
      let bodyStr = "";
      if (e.response.stream) {
        if (Buffer.isBuffer(e.response.stream)) bodyStr = e.response.stream.toString("utf8");
        else if (Array.isArray(e.response.stream.data)) bodyStr = Buffer.from(e.response.stream.data).toString("utf8");
        else if (typeof e.response.stream === "string") bodyStr = e.response.stream;
      }
      response = {
        code: e.response.code,
        status: e.response.status,
        responseTime: e.response.responseTime,
        contentType: ctObj ? ctObj.value : "",
        bodyPreview: bodyStr.slice(0, 1200),
      };
    }

    const assertions = (e.assertions || []).map((a) => ({
      assertion: a.assertion,
      passed: !a.error,
      error: a.error ? a.error.message || String(a.error) : null,
    }));

    return {
      item: { name: e.item ? e.item.name : "" },
      primaryRequest: {
        method: primaryMethod,
        url: primaryUrl,
      },
      request: {
        method: wireMethod,
        url: wireUrl,
        headers,
      },
      hasPostConditionSubRequest: isSubReqOverride,
      response,
      assertions,
    };
  });

  const compact = {
    meta: {
      generatedAt: new Date().toISOString(),
      collection: raw.collection && raw.collection.info ? raw.collection.info.name : "",
      stats: raw.run.stats,
    },
    executions,
  };

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(compact, null, 2), "utf8");
  const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(`Compacted ${rawPath} -> ${outPath} (${executions.length} executions, ${kb} KB)`);
}

if (require.main === module) {
  const [, , rawPath, outPath, baseUrl] = process.argv;
  if (!rawPath || !outPath) {
    console.error("Usage: node HW06/scripts/compact_newman.js <raw.json> <compact.json> [baseUrl]");
    process.exit(1);
  }
  compactNewman(rawPath, outPath, baseUrl || "http://localhost:3000");
}

module.exports = { compactNewman, serializeUrl };
