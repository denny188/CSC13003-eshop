/**
 * Builds Postman Collection v2.1 (135 TCs across API 1, API 2, API 3 + Setup + Saved Examples),
 * Local & CI Environments, and Data-Driven Collection + CSV for HW06 (23120233).
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..", "..");
const POSTMAN_DIR = path.join(ROOT, "HW06", "postman");
const DATA_DIR = path.join(POSTMAN_DIR, "data");
fs.mkdirSync(DATA_DIR, { recursive: true });

const STUDENT_ID = "23120233";

// Helper to create Postman request item
function makeItem({
  name,
  method = "GET",
  urlPath,
  headers = [],
  body = null,
  bodyRaw = null,
  prerequest = [],
  tests = [],
  savedResponses = [],
}) {
  const fullUrl = `{{baseUrl}}${urlPath}`;
  const reqHeaders = headers.map((h) => ({ key: h.key, value: h.value, type: "text" }));
  const request = {
    method,
    header: reqHeaders,
    url: fullUrl,
  };
  if (bodyRaw !== null) {
    request.body = { mode: "raw", raw: bodyRaw };
  } else if (body !== null) {
    if (!reqHeaders.some((h) => h.key.toLowerCase() === "content-type")) {
      request.header.push({ key: "Content-Type", value: "application/json", type: "text" });
    }
    request.body = {
      mode: "raw",
      raw: JSON.stringify(body, null, 2),
      options: { raw: { language: "json" } },
    };
  }
  const events = [];
  if (prerequest.length > 0) {
    events.push({
      listen: "prerequest",
      script: { type: "text/javascript", exec: prerequest },
    });
  }
  if (tests.length > 0) {
    events.push({
      listen: "test",
      script: { type: "text/javascript", exec: tests },
    });
  }
  return {
    name,
    event: events,
    request,
    response: savedResponses,
  };
}

function makeSavedExample(name, originalRequest, status, code, bodyObj) {
  return {
    name,
    originalRequest,
    status,
    code,
    _postman_previewlanguage: "json",
    header: [
      { key: "Content-Type", value: "application/json; charset=utf-8" },
      { key: "X-Student-Id", value: STUDENT_ID },
    ],
    body: JSON.stringify(bodyObj, null, 2),
  };
}

const AUTH_ADMIN = [{ key: "Authorization", value: "Bearer {{adminToken}}" }];
const AUTH_USER = [{ key: "Authorization", value: "Bearer {{userToken}}" }];
const AUTH_CART_VALID = [{ key: "Authorization", value: "Bearer {{cartValidToken}}" }];
const AUTH_CART_NEG = [{ key: "Authorization", value: "Bearer {{cartNegToken}}" }];
const AUTH_CART_STATE = [{ key: "Authorization", value: "Bearer {{cartStateToken}}" }];
const AUTH_CART_MERGE = [{ key: "Authorization", value: "Bearer {{cartMergeToken}}" }];
const AUTH_CART_ISO_B = [{ key: "Authorization", value: "Bearer {{cartIsoBToken}}" }];

const TAMPERED_JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzAwMDAwMDAwfQ.INVALID_SIGNATURE_FOR_HW06_TEST";

// Reusable test snippet generators
const assertJson200 = () => [
  `pm.test("Status code is 200 OK", () => pm.response.to.have.status(200));`,
  `pm.test("Content-Type is application/json", () => pm.expect(pm.response.headers.get("Content-Type") || "").to.include("application/json"));`,
];

const assertJsonError = (codes = [400], label = "400 Bad Request") => [
  `pm.test("Status code is ${label}", () => pm.expect(${JSON.stringify(codes)}).to.include(pm.response.code));`,
  `pm.test("Error response is JSON with {error: string} and no HTML stack trace", () => {`,
  `  const ct = pm.response.headers.get("Content-Type") || "";`,
  `  pm.expect(ct).to.include("application/json");`,
  `  const data = pm.response.json();`,
  `  pm.expect(data).to.be.an("object").and.have.property("error").that.is.a("string").and.not.empty;`,
  `  pm.expect(pm.response.text()).to.not.include("<pre>");`,
  `});`,
];

const assertProductsEmptySafe = (extraCheck = "") => [
  ...assertJson200(),
  `pm.test("Response is safe empty JSON array [] with no SQL/HTML leakage", () => {`,
  `  const txt = pm.response.text();`,
  `  pm.expect(txt).to.not.include("SQLITE_ERROR");`,
  `  pm.expect(txt).to.not.include("<h1>");`,
  `  const data = pm.response.json();`,
  `  pm.expect(data).to.be.an("array").that.has.lengthOf(0);`,
  extraCheck,
  `});`,
];

// ============================================================
// FOLDER 00 — SETUP & AUTH
// ============================================================
function makeRegisterAndLogin(label, emailVar, tokenVar) {
  return [
    makeItem({
      name: `[SETUP] Register ${label}`,
      method: "POST",
      urlPath: "/api/register",
      prerequest: [
        `const ts = Date.now() + "_" + Math.floor(Math.random() * 100000);`,
        `pm.environment.set("${emailVar}", "hw06_${label.toLowerCase()}_" + ts + "@eshop.com");`,
      ],
      body: {
        name: `HW06 ${label}`,
        email: `{{${emailVar}}}`,
        password: "User1234!",
      },
      tests: [
        `pm.test("[SETUP] Registered ${label}", () => pm.expect(pm.response.code).to.eql(200));`,
      ],
    }),
    makeItem({
      name: `[SETUP] Login ${label}`,
      method: "POST",
      urlPath: "/api/login",
      body: {
        email: `{{${emailVar}}}`,
        password: "User1234!",
      },
      tests: [
        `pm.test("[SETUP] Logged in ${label}", () => {`,
        `  pm.response.to.have.status(200);`,
        `  const d = pm.response.json();`,
        `  pm.expect(d.token).to.be.a("string");`,
        `  pm.environment.set("${tokenVar}", d.token);`,
        `});`,
      ],
    }),
  ];
}

const folder00 = {
  name: "00 - Setup & Auth",
  item: [
    makeItem({
      name: "[SETUP] Login Admin (admin@eshop.com)",
      method: "POST",
      urlPath: "/api/login",
      body: { email: "{{adminEmail}}", password: "{{adminPassword}}" },
      tests: [
        `pm.test("[SETUP] Admin login succeeded", () => {`,
        `  pm.response.to.have.status(200);`,
        `  const d = pm.response.json();`,
        `  pm.expect(d.token).to.be.a("string");`,
        `  pm.expect(d.user.role).to.eql("admin");`,
        `  pm.environment.set("adminToken", d.token);`,
        `});`,
      ],
    }),
    makeItem({
      name: "[SETUP] Login Normal User (test@eshop.com)",
      method: "POST",
      urlPath: "/api/login",
      body: { email: "{{userEmail}}", password: "{{userPassword}}" },
      tests: [
        `pm.test("[SETUP] Normal user login succeeded", () => {`,
        `  pm.response.to.have.status(200);`,
        `  const d = pm.response.json();`,
        `  pm.expect(d.token).to.be.a("string");`,
        `  pm.expect(d.user.role).to.eql("user");`,
        `  pm.environment.set("userToken", d.token);`,
        `});`,
      ],
    }),
    ...makeRegisterAndLogin("CartValid", "cartValidEmail", "cartValidToken"),
    ...makeRegisterAndLogin("CartNeg", "cartNegEmail", "cartNegToken"),
    ...makeRegisterAndLogin("CartState", "cartStateEmail", "cartStateToken"),
    ...makeRegisterAndLogin("CartMerge", "cartMergeEmail", "cartMergeToken"),
    ...makeRegisterAndLogin("CartIsoA", "cartIsoAEmail", "cartIsoAToken"),
    ...makeRegisterAndLogin("CartIsoB", "cartIsoBEmail", "cartIsoBToken"),
  ],
};

// ============================================================
// FOLDER 01 — API 1: GET /api/products (FR-05) — 45 TCs
// ============================================================
const seedProductExample = [
  {
    id: 1,
    name: "iPhone 15 Pro Max",
    price: 30000000,
    description: "Điện thoại cao cấp của Apple",
    imageUrl: "https://placehold.co/300x300/png?text=iPhone+15",
    category_id: 1,
  },
];

const api1Items = [
  // Domain Partitions (TC-PROD-01..14)
  makeItem({
    name: "TC-PROD-01 | [Domain] GET all products without search param",
    urlPath: "/api/products",
    tests: [
      ...assertJson200(),
      `pm.test("Returns JSON array with >= 5 seed products", () => {`,
      `  const data = pm.response.json();`,
      `  pm.expect(data).to.be.an("array");`,
      `  pm.expect(data.length).to.be.at.least(5);`,
      `});`,
    ],
    savedResponses: [
      makeSavedExample(
        "200 OK - Product List",
        { method: "GET", url: "{{baseUrl}}/api/products" },
        "OK",
        200,
        seedProductExample
      ),
    ],
  }),
  makeItem({
    name: "TC-PROD-02 | [Domain] Empty search query (?search=)",
    urlPath: "/api/products?search=",
    tests: [
      ...assertJson200(),
      `pm.test("Empty search returns full catalog (>= 5)", () => {`,
      `  const data = pm.response.json();`,
      `  pm.expect(data).to.be.an("array");`,
      `  pm.expect(data.length).to.be.at.least(5);`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-PROD-03 | [Domain] Whitespace-only search (?search=%20%20%20)",
    urlPath: "/api/products?search=%20%20%20",
    tests: [
      ...assertJson200(),
      `pm.test("Whitespace-only search treated as empty returns full catalog (>= 5)", () => {`,
      `  const data = pm.response.json();`,
      `  pm.expect(data).to.be.an("array");`,
      `  pm.expect(data.length).to.be.at.least(5);`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-PROD-04 | [Domain] Exact product name match (iPhone 15 Pro Max)",
    urlPath: "/api/products?search=iPhone%2015%20Pro%20Max",
    tests: [
      ...assertJson200(),
      `pm.test("Exact match returns iPhone 15 Pro Max", () => {`,
      `  const data = pm.response.json();`,
      `  pm.expect(data).to.be.an("array").that.has.lengthOf(1);`,
      `  pm.expect(data[0].name).to.eql("iPhone 15 Pro Max");`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-PROD-05 | [Domain] Partial substring match (?search=Pro)",
    urlPath: "/api/products?search=Pro",
    tests: [
      ...assertJson200(),
      `pm.test("Substring 'Pro' matches 3 seed products", () => {`,
      `  const data = pm.response.json();`,
      `  pm.expect(data).to.be.an("array").that.has.lengthOf(3);`,
      `  data.forEach(p => pm.expect(p.name.toLowerCase()).to.include("pro"));`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-PROD-06 | [Domain] Non-existent keyword (?search=NonExistentXYZ999)",
    urlPath: "/api/products?search=NonExistentXYZ999",
    tests: assertProductsEmptySafe(),
    savedResponses: [
      makeSavedExample(
        "200 OK - Empty Search Result",
        { method: "GET", url: "{{baseUrl}}/api/products?search=NonExistentXYZ999" },
        "OK",
        200,
        []
      ),
    ],
  }),
  makeItem({
    name: "TC-PROD-07 | [Domain] Case-insensitive ASCII lowercase (?search=iphone)",
    urlPath: "/api/products?search=iphone",
    tests: [
      ...assertJson200(),
      `pm.test("Lowercase 'iphone' finds iPhone 15 Pro Max", () => {`,
      `  const data = pm.response.json();`,
      `  pm.expect(data.some(p => p.name === "iPhone 15 Pro Max")).to.be.true;`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-PROD-08 | [Domain] Case-insensitive ASCII uppercase (?search=MACBOOK)",
    urlPath: "/api/products?search=MACBOOK",
    tests: [
      ...assertJson200(),
      `pm.test("Uppercase 'MACBOOK' finds MacBook Pro M3", () => {`,
      `  const data = pm.response.json();`,
      `  pm.expect(data.some(p => p.name === "MacBook Pro M3")).to.be.true;`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-PROD-09 | [Domain] Vietnamese diacritics lowercase (?search=Bàn phím)",
    urlPath: `/api/products?search=${encodeURIComponent("Bàn phím")}`,
    tests: [
      ...assertJson200(),
      `pm.test("Vietnamese keyword finds Bàn phím cơ Keychron Q1", () => {`,
      `  const data = pm.response.json();`,
      `  pm.expect(data.some(p => p.name === "Bàn phím cơ Keychron Q1")).to.be.true;`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-PROD-10 | [Domain] Pure numeric keyword (?search=15)",
    urlPath: "/api/products?search=15",
    tests: [
      ...assertJson200(),
      `pm.test("Numeric '15' finds iPhone 15 Pro Max", () => {`,
      `  const data = pm.response.json();`,
      `  pm.expect(data.some(p => p.name === "iPhone 15 Pro Max")).to.be.true;`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-PROD-11 | [Domain] URL-encoded safe special chars (!@$^&*())",
    urlPath: `/api/products?search=${encodeURIComponent("!@$^&*()")}`,
    tests: assertProductsEmptySafe(),
  }),
  makeItem({
    name: "TC-PROD-12 | [Domain] URL-encoded multi-word space (MacBook%20Pro)",
    urlPath: "/api/products?search=MacBook%20Pro",
    tests: [
      ...assertJson200(),
      `pm.test("Finds MacBook Pro M3", () => {`,
      `  const data = pm.response.json();`,
      `  pm.expect(data.some(p => p.name === "MacBook Pro M3")).to.be.true;`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-PROD-13 | [Domain] Long search query (500 chars)",
    urlPath: `/api/products?search=${"a".repeat(500)}`,
    tests: assertProductsEmptySafe(),
  }),
  makeItem({
    name: "TC-PROD-14 | [Domain] Unknown extra query parameters (?foo=bar&page=1)",
    urlPath: "/api/products?foo=bar&page=1",
    tests: [
      ...assertJson200(),
      `pm.test("Ignores unknown query params and returns full list", () => {`,
      `  pm.expect(pm.response.json().length).to.be.at.least(5);`,
      `});`,
    ],
  }),

  // State Transitions (TC-PROD-15..20)
  makeItem({
    name: "TC-PROD-15 | [State] Baseline seed catalog contains all 5 expected products",
    urlPath: "/api/products",
    tests: [
      ...assertJson200(),
      `pm.test("Contains all 5 seeded products", () => {`,
      `  const names = pm.response.json().map(p => p.name);`,
      `  ["iPhone 15 Pro Max", "Samsung Galaxy S24 Ultra", "MacBook Pro M3", "Tai nghe AirPods Pro 2", "Bàn phím cơ Keychron Q1"].forEach(n => pm.expect(names).to.include(n));`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-PROD-16 | [State] Create -> Search transition reflects new product",
    urlPath: "/api/products?search=HW06_StateProd_Alpha",
    prerequest: [
      `pm.sendRequest({`,
      `  url: pm.environment.get("baseUrl") + "/api/products",`,
      `  method: "POST",`,
      `  header: { "Content-Type": "application/json", "Authorization": "Bearer " + pm.environment.get("adminToken"), "X-Student-Id": pm.environment.get("studentId") || "23120233" },`,
      `  body: { mode: "raw", raw: JSON.stringify({ name: "HW06_StateProd_Alpha", price: 123000, description: "State test", imageUrl: "", category_id: 1 }) }`,
      `}, (err, res) => { if (!err && res) pm.environment.set("stateProductId", res.json().id); });`,
    ],
    tests: [
      ...assertJson200(),
      `pm.test("Newly created product is immediately searchable", () => {`,
      `  const data = pm.response.json();`,
      `  pm.expect(data.some(p => p.name === "HW06_StateProd_Alpha" && p.price === 123000)).to.be.true;`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-PROD-17 | [State] Update -> Search transition reflects renamed product",
    urlPath: "/api/products?search=HW06_StateProd_Beta",
    prerequest: [
      `pm.sendRequest({`,
      `  url: pm.environment.get("baseUrl") + "/api/products/" + pm.environment.get("stateProductId"),`,
      `  method: "PUT",`,
      `  header: { "Content-Type": "application/json", "Authorization": "Bearer " + pm.environment.get("adminToken"), "X-Student-Id": pm.environment.get("studentId") || "23120233" },`,
      `  body: { mode: "raw", raw: JSON.stringify({ name: "HW06_StateProd_Beta", price: 125000, description: "Updated", imageUrl: "", category_id: 1 }) }`,
      `}, () => {});`,
    ],
    tests: [
      ...assertJson200(),
      `pm.test("Updated product name is searchable", () => {`,
      `  const data = pm.response.json();`,
      `  pm.expect(data.some(p => p.name === "HW06_StateProd_Beta" && p.price === 125000)).to.be.true;`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-PROD-18 | [State] Update -> Old product name no longer appears",
    urlPath: "/api/products?search=HW06_StateProd_Alpha",
    tests: assertProductsEmptySafe(),
  }),
  makeItem({
    name: "TC-PROD-19 | [State] Delete -> Search transition removes product",
    urlPath: "/api/products?search=HW06_StateProd_Beta",
    prerequest: [
      `pm.sendRequest({`,
      `  url: pm.environment.get("baseUrl") + "/api/products/" + pm.environment.get("stateProductId"),`,
      `  method: "DELETE",`,
      `  header: { "Authorization": "Bearer " + pm.environment.get("adminToken"), "X-Student-Id": pm.environment.get("studentId") || "23120233" }`,
      `}, () => {});`,
    ],
    tests: assertProductsEmptySafe(),
  }),
  makeItem({
    name: "TC-PROD-20 | [State] Idempotency of repeated GET /api/products?search=Samsung",
    urlPath: "/api/products?search=Samsung",
    tests: [
      ...assertJson200(),
      `const first = pm.response.text();`,
      `pm.sendRequest({ url: pm.environment.get("baseUrl") + "/api/products?search=Samsung", method: "GET", header: { "X-Student-Id": pm.environment.get("studentId") || "23120233" } }, (err, res) => {`,
      `  pm.test("Second identical GET returns identical payload", () => {`,
      `    pm.expect(err).to.be.null;`,
      `    pm.expect(res.code).to.eql(200);`,
      `    pm.expect(res.text()).to.eql(first);`,
      `  });`,
      `});`,
    ],
  }),

  // Security (TC-PROD-21..32)
  makeItem({
    name: "TC-PROD-21 | [Security SEC-05] SQLi Classic OR bypass (NoMatch' OR '1'='1'--)",
    urlPath: `/api/products?search=${encodeURIComponent("NoMatch' OR '1'='1'--")}`,
    tests: assertProductsEmptySafe(),
  }),
  makeItem({
    name: "TC-PROD-22 | [Security SEC-05] SQLi Boolean OR 1=1 (iPhone' OR 1=1--)",
    urlPath: `/api/products?search=${encodeURIComponent("iPhone' OR 1=1--")}`,
    tests: assertProductsEmptySafe(),
  }),
  makeItem({
    name: "TC-PROD-23 | [Security SEC-05] SQLi Error-based single quote (')",
    urlPath: `/api/products?search=${encodeURIComponent("'")}`,
    tests: assertProductsEmptySafe(),
  }),
  makeItem({
    name: "TC-PROD-24 | [Security SEC-05] SQLi Comment truncation (Max'--)",
    urlPath: `/api/products?search=${encodeURIComponent("Max'--")}`,
    tests: assertProductsEmptySafe(),
  }),
  makeItem({
    name: "TC-PROD-25 | [Security SEC-05] SQLi Stacked query ('; DROP TABLE products;--)",
    urlPath: `/api/products?search=${encodeURIComponent("'; DROP TABLE products;--")}`,
    tests: [
      ...assertProductsEmptySafe(),
      `pm.sendRequest({ url: pm.environment.get("baseUrl") + "/api/products", method: "GET", header: { "X-Student-Id": pm.environment.get("studentId") || "23120233" } }, (err, res) => {`,
      `  pm.test("Products table remains intact after stacked query attempt", () => {`,
      `    pm.expect(res.code).to.eql(200);`,
      `    pm.expect(res.json().length).to.be.at.least(5);`,
      `  });`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-PROD-26 | [Security SEC-04] Basic XSS payload without quote (<script>alert(1)</script>)",
    urlPath: `/api/products?search=${encodeURIComponent("<script>alert(1)</script>")}`,
    tests: assertProductsEmptySafe(`pm.expect(txt).to.not.include("<script>");`),
  }),
  makeItem({
    name: "TC-PROD-27 | [Security SEC-02] Public read accessible without Authorization header",
    urlPath: "/api/products",
    tests: [
      ...assertJson200(),
      `pm.test("Public catalog accessible without JWT", () => pm.expect(pm.response.json().length).to.be.at.least(5));`,
    ],
  }),
  makeItem({
    name: "TC-PROD-28 | [Security SEC-02] Garbage Authorization token does not crash public read",
    urlPath: "/api/products",
    headers: [{ key: "Authorization", value: "Bearer invalid.jwt.token" }],
    tests: [
      ...assertJson200(),
      `pm.test("Returns product array cleanly", () => pm.expect(pm.response.json()).to.be.an("array"));`,
    ],
  }),
  makeItem({
    name: "TC-PROD-29 | [Security SEC-01] No sensitive user fields leaked in normal response",
    urlPath: "/api/products",
    tests: [
      ...assertJson200(),
      `pm.test("No password/reset_token/login_attempts exposed", () => {`,
      `  const txt = pm.response.text();`,
      `  ["password", "reset_token", "login_attempts", "Admin123!"].forEach(s => pm.expect(txt).to.not.include(s));`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-PROD-30 | [Security SEC-05] SQL syntax error disclosure check (' AND ()",
    urlPath: `/api/products?search=${encodeURIComponent("' AND (")}`,
    tests: assertProductsEmptySafe(),
  }),
  makeItem({
    name: "TC-PROD-31 | [Security SEC-02] Valid User JWT works cleanly on GET /api/products",
    urlPath: "/api/products",
    headers: AUTH_USER,
    tests: [
      ...assertJson200(),
      `pm.test("User token returns valid product array", () => pm.expect(pm.response.json().length).to.be.at.least(5));`,
    ],
  }),
  makeItem({
    name: "TC-PROD-32 | [Security SEC-03] Valid Admin JWT returns same public schema",
    urlPath: "/api/products",
    headers: AUTH_ADMIN,
    tests: [
      ...assertJson200(),
      `pm.test("Admin token returns exact 6 public keys per item", () => {`,
      `  const data = pm.response.json();`,
      `  pm.expect(Object.keys(data[0]).sort()).to.eql(["category_id", "description", "id", "imageUrl", "name", "price"]);`,
      `});`,
    ],
  }),

  // Schema Validation (TC-PROD-33..38)
  makeItem({
    name: "TC-PROD-33 | [Schema] Content-Type application/json and root JSON Array",
    urlPath: "/api/products",
    tests: [
      ...assertJson200(),
      `pm.test("Root body is JSON Array", () => pm.expect(pm.response.json()).to.be.an("array"));`,
    ],
  }),
  makeItem({
    name: "TC-PROD-34 | [Schema] Strict Ajv JSON Schema validation (additionalProperties: false)",
    urlPath: "/api/products",
    tests: [
      ...assertJson200(),
      `pm.test("Every product strictly conforms to OpenAPI Product schema", () => {`,
      `  const Ajv = require("ajv");`,
      `  const ajv = new Ajv({ allErrors: true });`,
      `  const schema = {`,
      `    type: "array",`,
      `    minItems: 5,`,
      `    items: {`,
      `      type: "object",`,
      `      required: ["id", "name", "price", "description", "imageUrl", "category_id"],`,
      `      additionalProperties: false,`,
      `      properties: {`,
      `        id: { type: "integer", minimum: 1 },`,
      `        name: { type: "string", minLength: 1 },`,
      `        price: { type: "number", exclusiveMinimum: 0 },`,
      `        description: { type: "string" },`,
      `        imageUrl: { type: "string" },`,
      `        category_id: { type: "integer", minimum: 1 }`,
      `      }`,
      `    }`,
      `  };`,
      `  const valid = ajv.validate(schema, pm.response.json());`,
      `  pm.expect(valid, JSON.stringify(ajv.errors)).to.be.true;`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-PROD-35 | [Schema] Empty search response is exact JSON []",
    urlPath: "/api/products?search=NoSuchItem999",
    tests: assertProductsEmptySafe(),
  }),
  makeItem({
    name: "TC-PROD-36 | [Schema] Price field is number across both odd and even product IDs",
    urlPath: "/api/products",
    tests: [
      ...assertJson200(),
      `pm.test("All products (odd and even IDs) have numeric price > 0", () => {`,
      `  pm.response.json().forEach(p => {`,
      `    pm.expect(p.price).to.be.a("number").and.above(0);`,
      `  });`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-PROD-37 | [Schema] X-Student-Id header attached & latency < 1000ms",
    urlPath: "/api/products",
    tests: [
      ...assertJson200(),
      `pm.test("Request contains X-Student-Id: 23120233", () => pm.expect(pm.request.headers.get("X-Student-Id")).to.eql("23120233"));`,
      `pm.test("Response time < 1000ms", () => pm.expect(pm.response.responseTime).to.be.below(1000));`,
    ],
  }),
  makeItem({
    name: "TC-PROD-38 | [Schema] Legitimate apostrophe keyword (O'Reilly) returns JSON, not HTML 500",
    urlPath: `/api/products?search=${encodeURIComponent("O'Reilly")}`,
    tests: assertProductsEmptySafe(),
  }),

  // Human-Extended (TC-PROD-39..45)
  makeItem({
    name: "TC-PROD-39 | [Human-Ext SEC-05/01] 6-Column UNION SELECT users table credential exfiltration",
    urlPath: `/api/products?search=${encodeURIComponent("xyz' UNION SELECT id, email, password, role, name, 1 FROM users--")}`,
    tests: assertProductsEmptySafe(
      `pm.expect(txt).to.not.include("admin@eshop.com"); pm.expect(txt).to.not.include("Admin123!"); pm.expect(txt).to.not.include("test@eshop.com");`
    ),
  }),
  makeItem({
    name: "TC-PROD-40 | [Human-Ext SEC-05] SQL LIKE wildcard '%' must be escaped literally",
    urlPath: `/api/products?search=${encodeURIComponent("%")}`,
    tests: assertProductsEmptySafe(),
  }),
  makeItem({
    name: "TC-PROD-41 | [Human-Ext SEC-05] SQL LIKE single-char wildcard '_' must be escaped literally",
    urlPath: "/api/products?search=_",
    tests: assertProductsEmptySafe(),
  }),
  makeItem({
    name: "TC-PROD-42 | [Human-Ext Unicode] Vietnamese uppercase diacritics (?search=BÀN PHÍM) case-insensitive match",
    urlPath: `/api/products?search=${encodeURIComponent("BÀN PHÍM")}`,
    tests: [
      ...assertJson200(),
      `pm.test("Vietnamese uppercase 'BÀN PHÍM' matches 'Bàn phím cơ Keychron Q1'", () => {`,
      `  const data = pm.response.json();`,
      `  pm.expect(data.some(p => p.name === "Bàn phím cơ Keychron Q1")).to.be.true;`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-PROD-43 | [Human-Ext SEC-04] Reflected HTML/XSS via SQL 500 error page",
    urlPath: `/api/products?search=${encodeURIComponent(`' "<img src=x onerror=alert(1)>"`)}`,
    tests: assertProductsEmptySafe(`pm.expect(txt).to.not.include("<img src=x onerror=alert(1)>");`),
  }),
  makeItem({
    name: "TC-PROD-44 | [Human-Ext Domain] Leading/trailing whitespace trimmed (?search=%20iPhone%20)",
    urlPath: "/api/products?search=%20iPhone%20",
    tests: [
      ...assertJson200(),
      `pm.test("Trimmed ' iPhone ' finds iPhone 15 Pro Max", () => {`,
      `  const data = pm.response.json();`,
      `  pm.expect(data.some(p => p.name === "iPhone 15 Pro Max")).to.be.true;`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-PROD-45 | [Human-Ext HPP] Duplicate search parameter rejected cleanly (?search=iPhone&search=Samsung)",
    urlPath: "/api/products?search=iPhone&search=Samsung",
    tests: assertJsonError([400], "400 Bad Request"),
    savedResponses: [
      makeSavedExample(
        "400 Bad Request - Duplicate Search Param",
        { method: "GET", url: "{{baseUrl}}/api/products?search=iPhone&search=Samsung" },
        "Bad Request",
        400,
        { error: "Duplicate search parameter is not allowed" }
      ),
    ],
  }),
];

// ============================================================
// FOLDER 02 — API 2: POST /api/cart (FR-07) — 45 TCs
// ============================================================
const api2Items = [
  // Domain Partitions (TC-CART-01..18)
  makeItem({
    name: "TC-CART-01 | [Domain] Valid item lower boundary quantity = 1",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_VALID,
    body: { id: 1, name: "iPhone 15 Pro Max", price: 30000000, quantity: 1 },
    tests: [
      ...assertJson200(),
      `pm.test("Added to cart message returned", () => pm.expect(pm.response.json().message).to.eql("Added to cart"));`,
    ],
    savedResponses: [
      makeSavedExample(
        "200 OK - Added to Cart",
        { method: "POST", url: "{{baseUrl}}/api/cart" },
        "OK",
        200,
        { message: "Added to cart" }
      ),
    ],
  }),
  makeItem({
    name: "TC-CART-02 | [Domain] Valid item standard quantity = 2",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_VALID,
    body: { id: 2, name: "Samsung Galaxy S24 Ultra", price: 28000000, quantity: 2 },
    tests: assertJson200(),
  }),
  makeItem({
    name: "TC-CART-03 | [Domain] Valid item high quantity = 99",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_VALID,
    body: { id: 3, name: "MacBook Pro M3", price: 45000000, quantity: 99 },
    tests: assertJson200(),
  }),
  makeItem({
    name: "TC-CART-04 | [Domain] Non-existent product id = 999999",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { id: 999999, name: "Ghost Product", price: 100000, quantity: 1 },
    tests: assertJsonError([400, 404], "404 Not Found or 400"),
    savedResponses: [
      makeSavedExample(
        "404 Not Found - Product Does Not Exist",
        { method: "POST", url: "{{baseUrl}}/api/cart" },
        "Not Found",
        404,
        { error: "Product not found" }
      ),
    ],
  }),
  makeItem({
    name: "TC-CART-05 | [Domain] Invalid id boundary = 0",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { id: 0, name: "Zero", price: 100000, quantity: 1 },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-CART-06 | [Domain] Invalid negative id = -1",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { id: -1, name: "Neg", price: 100000, quantity: 1 },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-CART-07 | [Domain] Invalid string id = 'abc'",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { id: "abc", name: "StrId", price: 100000, quantity: 1 },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-CART-08 | [Domain] Missing required field id",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { name: "iPhone 15 Pro Max", price: 30000000, quantity: 1 },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-CART-09 | [Domain] Invalid quantity boundary = 0",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { id: 1, name: "iPhone 15 Pro Max", price: 30000000, quantity: 0 },
    tests: assertJsonError([400], "400 Bad Request"),
    savedResponses: [
      makeSavedExample(
        "400 Bad Request - Invalid Quantity",
        { method: "POST", url: "{{baseUrl}}/api/cart" },
        "Bad Request",
        400,
        { error: "Quantity must be a positive integer >= 1" }
      ),
    ],
  }),
  makeItem({
    name: "TC-CART-10 | [Domain] Invalid negative quantity = -5",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { id: 1, name: "iPhone 15 Pro Max", price: 30000000, quantity: -5 },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-CART-11 | [Domain] Invalid string quantity = 'abc'",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { id: 1, name: "iPhone 15 Pro Max", price: 30000000, quantity: "abc" },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-CART-12 | [Domain] Missing required field quantity",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { id: 1, name: "iPhone 15 Pro Max", price: 30000000 },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-CART-13 | [Domain] Invalid zero price = 0",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { id: 1, name: "iPhone 15 Pro Max", price: 0, quantity: 1 },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-CART-14 | [Domain] Invalid negative price = -100000",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { id: 1, name: "iPhone 15 Pro Max", price: -100000, quantity: 1 },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-CART-15 | [Domain] Invalid string price = 'free'",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { id: 1, name: "iPhone 15 Pro Max", price: "free", quantity: 1 },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-CART-16 | [Domain] Invalid empty name = ''",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { id: 1, name: "", price: 30000000, quantity: 1 },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-CART-17 | [Domain] Invalid oversized name (260 chars > 255)",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { id: 1, name: "A".repeat(260), price: 30000000, quantity: 1 },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-CART-18 | [Domain] Valid accessory product id = 4, qty = 3",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_VALID,
    body: { id: 4, name: "Tai nghe AirPods Pro 2", price: 6000000, quantity: 3 },
    tests: assertJson200(),
  }),

  // State Transitions (TC-CART-19..24 on isolated cartStateToken)
  makeItem({
    name: "TC-CART-19 | [State] Initial empty cart on fresh user",
    method: "GET",
    urlPath: "/api/cart",
    headers: AUTH_CART_STATE,
    tests: [
      ...assertJson200(),
      `pm.test("Fresh user cart starts empty []", () => pm.expect(pm.response.json()).to.be.an("array").that.has.lengthOf(0));`,
    ],
  }),
  makeItem({
    name: "TC-CART-20 | [State] Transition Empty -> 1 Item (id: 1, qty: 1)",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_STATE,
    body: { id: 1, name: "iPhone 15 Pro Max", price: 30000000, quantity: 1 },
    tests: assertJson200(),
  }),
  makeItem({
    name: "TC-CART-21 | [State] Verify 1-Item state via GET /api/cart",
    method: "GET",
    urlPath: "/api/cart",
    headers: AUTH_CART_STATE,
    tests: [
      ...assertJson200(),
      `pm.test("Cart has exactly 1 item (id=1, qty=1)", () => {`,
      `  const d = pm.response.json();`,
      `  pm.expect(d).to.have.lengthOf(1);`,
      `  pm.expect(d[0].id).to.eql(1);`,
      `  pm.expect(d[0].quantity).to.eql(1);`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-CART-22 | [State] Transition 1 Item -> 2 Distinct Items (add id: 2, qty: 2)",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_STATE,
    body: { id: 2, name: "Samsung Galaxy S24 Ultra", price: 28000000, quantity: 2 },
    tests: assertJson200(),
  }),
  makeItem({
    name: "TC-CART-23 | [State] Verify 2-Distinct-Items state via GET /api/cart",
    method: "GET",
    urlPath: "/api/cart",
    headers: AUTH_CART_STATE,
    tests: [
      ...assertJson200(),
      `pm.test("Cart has 2 distinct products (id 1 and 2)", () => {`,
      `  const ids = pm.response.json().map(i => i.id);`,
      `  pm.expect(ids).to.have.lengthOf(2);`,
      `  pm.expect(ids).to.include.members([1, 2]);`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-CART-24 | [State] Checkout populated cart via POST /api/checkout",
    method: "POST",
    urlPath: "/api/checkout",
    headers: AUTH_CART_STATE,
    body: { total_amount: 86000000, shipping_address: "227 Nguyen Van Cu, Q5, TP.HCM" },
    tests: [
      ...assertJson200(),
      `pm.test("Checkout succeeds and returns orderId", () => {`,
      `  const d = pm.response.json();`,
      `  pm.expect(d.orderId).to.be.a("number");`,
      `});`,
    ],
  }),

  // Security (TC-CART-25..33)
  makeItem({
    name: "TC-CART-25 | [Security SEC-02] Missing Authorization header returns 401",
    method: "POST",
    urlPath: "/api/cart",
    body: { id: 1, name: "iPhone 15 Pro Max", price: 30000000, quantity: 1 },
    tests: assertJsonError([401], "401 Unauthorized"),
    savedResponses: [
      makeSavedExample(
        "401 Unauthorized - Missing Token",
        { method: "POST", url: "{{baseUrl}}/api/cart" },
        "Unauthorized",
        401,
        { error: "Unauthorized" }
      ),
    ],
  }),
  makeItem({
    name: "TC-CART-26 | [Security SEC-02] Empty Bearer header returns 401",
    method: "POST",
    urlPath: "/api/cart",
    headers: [{ key: "Authorization", value: "Bearer" }],
    body: { id: 1, name: "iPhone 15 Pro Max", price: 30000000, quantity: 1 },
    tests: assertJsonError([401], "401 Unauthorized"),
  }),
  makeItem({
    name: "TC-CART-27 | [Security SEC-02] Garbage JWT returns 403",
    method: "POST",
    urlPath: "/api/cart",
    headers: [{ key: "Authorization", value: "Bearer invalid.token.xyz" }],
    body: { id: 1, name: "iPhone 15 Pro Max", price: 30000000, quantity: 1 },
    tests: assertJsonError([403], "403 Forbidden"),
  }),
  makeItem({
    name: "TC-CART-28 | [Security SEC-02] Tampered JWT signature returns 403",
    method: "POST",
    urlPath: "/api/cart",
    headers: [{ key: "Authorization", value: `Bearer ${TAMPERED_JWT}` }],
    body: { id: 1, name: "iPhone 15 Pro Max", price: 30000000, quantity: 1 },
    tests: assertJsonError([403], "403 Forbidden"),
  }),
  makeItem({
    name: "TC-CART-29 | [Security SEC-02] Wrong Basic auth scheme rejected (401/403)",
    method: "POST",
    urlPath: "/api/cart",
    headers: [{ key: "Authorization", value: "Basic dXNlcjpwYXNz" }],
    body: { id: 1, name: "iPhone 15 Pro Max", price: 30000000, quantity: 1 },
    tests: assertJsonError([401, 403], "401 or 403"),
  }),
  makeItem({
    name: "TC-CART-30 | [Security SEC-04] Stored XSS in name rejected (<script>alert(1)</script>)",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { id: 1, name: "<script>alert(1)</script>", price: 30000000, quantity: 1 },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-CART-31 | [Security SEC-05] SQLi payload in id ('1 OR 1=1') rejected",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { id: "1 OR 1=1", name: "iPhone 15 Pro Max", price: 30000000, quantity: 1 },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-CART-32 | [Security SEC-04] Malformed JSON returns 400 JSON without HTML stack trace",
    method: "POST",
    urlPath: "/api/cart",
    headers: [...AUTH_CART_NEG, { key: "Content-Type", value: "application/json" }],
    bodyRaw: `{"id": 1, "quantity":`,
    tests: assertJsonError([400], "400 Bad Request JSON"),
  }),
  makeItem({
    name: "TC-CART-33 | [Security RFC 9110] Wrong Content-Type text/plain rejected (400/415 JSON)",
    method: "POST",
    urlPath: "/api/cart",
    headers: [...AUTH_CART_NEG, { key: "Content-Type", value: "text/plain" }],
    bodyRaw: "hello plain text",
    tests: assertJsonError([400, 415], "400 or 415 JSON"),
  }),

  // Schema Validation (TC-CART-34..38)
  makeItem({
    name: "TC-CART-34 | [Schema] POST /api/cart 200 OK strict Ajv schema",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_VALID,
    body: { id: 5, name: "Bàn phím cơ Keychron Q1", price: 4000000, quantity: 1 },
    tests: [
      ...assertJson200(),
      `pm.test("Matches {message: string} schema", () => {`,
      `  const Ajv = require("ajv");`,
      `  const ajv = new Ajv();`,
      `  const ok = ajv.validate({ type: "object", required: ["message"], additionalProperties: false, properties: { message: { type: "string", minLength: 1 } } }, pm.response.json());`,
      `  pm.expect(ok, JSON.stringify(ajv.errors)).to.be.true;`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-CART-35 | [Schema] GET /api/cart strict Ajv item schema on clean user",
    method: "GET",
    urlPath: "/api/cart",
    headers: AUTH_CART_VALID,
    tests: [
      ...assertJson200(),
      `pm.test("Every cart item strictly conforms to CartItem schema", () => {`,
      `  const Ajv = require("ajv");`,
      `  const ajv = new Ajv({ allErrors: true });`,
      `  const schema = {`,
      `    type: "array",`,
      `    minItems: 1,`,
      `    items: {`,
      `      type: "object",`,
      `      required: ["id", "name", "price", "quantity"],`,
      `      additionalProperties: false,`,
      `      properties: {`,
      `        id: { type: "integer", minimum: 1 },`,
      `        name: { type: "string", minLength: 1, maxLength: 255 },`,
      `        price: { type: "number", exclusiveMinimum: 0 },`,
      `        quantity: { type: "integer", minimum: 1 }`,
      `      }`,
      `    }`,
      `  };`,
      `  const ok = ajv.validate(schema, pm.response.json());`,
      `  pm.expect(ok, JSON.stringify(ajv.errors)).to.be.true;`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-CART-36 | [Schema] 401 error schema validation",
    method: "POST",
    urlPath: "/api/cart",
    body: { id: 1, name: "iPhone 15 Pro Max", price: 30000000, quantity: 1 },
    tests: assertJsonError([401], "401 Unauthorized"),
  }),
  makeItem({
    name: "TC-CART-37 | [Schema] 403 error schema validation",
    method: "POST",
    urlPath: "/api/cart",
    headers: [{ key: "Authorization", value: "Bearer wrong.token.here" }],
    body: { id: 1, name: "iPhone 15 Pro Max", price: 30000000, quantity: 1 },
    tests: assertJsonError([403], "403 Forbidden"),
  }),
  makeItem({
    name: "TC-CART-38 | [Schema] X-Student-Id header & response time < 1000ms",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_VALID,
    body: { id: 5, name: "Bàn phím cơ Keychron Q1", price: 4000000, quantity: 1 },
    tests: [
      ...assertJson200(),
      `pm.test("Request carries X-Student-Id: 23120233", () => pm.expect(pm.request.headers.get("X-Student-Id")).to.eql("23120233"));`,
      `pm.test("Response time < 1000ms", () => pm.expect(pm.response.responseTime).to.be.below(1000));`,
    ],
  }),

  // Human-Extended (TC-CART-39..45)
  makeItem({
    name: "TC-CART-39 | [Human-Ext FR-07] Duplicate product id must merge quantity (1 + 2 = 3), not duplicate row",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_MERGE,
    prerequest: [
      `pm.sendRequest({`,
      `  url: pm.environment.get("baseUrl") + "/api/cart",`,
      `  method: "POST",`,
      `  header: { "Content-Type": "application/json", "Authorization": "Bearer " + pm.environment.get("cartMergeToken"), "X-Student-Id": pm.environment.get("studentId") || "23120233" },`,
      `  body: { mode: "raw", raw: JSON.stringify({ id: 1, name: "iPhone 15 Pro Max", price: 30000000, quantity: 1 }) }`,
      `}, () => {});`,
    ],
    body: { id: 1, name: "iPhone 15 Pro Max", price: 30000000, quantity: 2 },
    tests: [
      ...assertJson200(),
      `pm.sendRequest({`,
      `  url: pm.environment.get("baseUrl") + "/api/cart",`,
      `  method: "GET",`,
      `  header: { "Authorization": "Bearer " + pm.environment.get("cartMergeToken"), "X-Student-Id": pm.environment.get("studentId") || "23120233" }`,
      `}, (err, res) => {`,
      `  pm.test("FR-07: Duplicate item merged into single entry with quantity === 3", () => {`,
      `    pm.expect(err).to.be.null;`,
      `    const items = res.json();`,
      `    pm.expect(items).to.have.lengthOf(1);`,
      `    pm.expect(items[0].id).to.eql(1);`,
      `    pm.expect(items[0].quantity).to.eql(3);`,
      `  });`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-CART-40 | [Human-Ext FR-08] Cart must be cleared after successful POST /api/checkout",
    method: "GET",
    urlPath: "/api/cart",
    headers: AUTH_CART_STATE,
    tests: [
      ...assertJson200(),
      `pm.test("FR-08: Cart is empty [] after checkout", () => {`,
      `  pm.expect(pm.response.json()).to.be.an("array").that.has.lengthOf(0);`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-CART-41 | [Human-Ext Business Logic] Price Tampering (price: 1 for 30,000,000₫ iPhone) rejected",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { id: 1, name: "iPhone 15 Pro Max", price: 1, quantity: 1 },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-CART-42 | [Human-Ext BVA] Float quantity (1.5) rejected as non-integer",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { id: 1, name: "iPhone 15 Pro Max", price: 30000000, quantity: 1.5 },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-CART-43 | [Human-Ext SEC-06] Mass Assignment extra fields (discount: 100, role: 'admin') rejected",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: { id: 1, name: "iPhone 15 Pro Max", price: 30000000, quantity: 1, discount: 100, role: "admin" },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-CART-44 | [Human-Ext Isolation] Cross-user cart isolation (User B cannot see User A cart)",
    method: "GET",
    urlPath: "/api/cart",
    headers: AUTH_CART_ISO_B,
    prerequest: [
      `pm.sendRequest({`,
      `  url: pm.environment.get("baseUrl") + "/api/cart",`,
      `  method: "POST",`,
      `  header: { "Content-Type": "application/json", "Authorization": "Bearer " + pm.environment.get("cartIsoAToken"), "X-Student-Id": pm.environment.get("studentId") || "23120233" },`,
      `  body: { mode: "raw", raw: JSON.stringify({ id: 5, name: "Bàn phím cơ Keychron Q1", price: 4000000, quantity: 2 }) }`,
      `}, () => {});`,
    ],
    tests: [
      ...assertJson200(),
      `pm.test("User B cart remains isolated and empty []", () => {`,
      `  pm.expect(pm.response.json()).to.be.an("array").that.has.lengthOf(0);`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-CART-45 | [Human-Ext Domain] Empty JSON object {} rejected with 400",
    method: "POST",
    urlPath: "/api/cart",
    headers: AUTH_CART_NEG,
    body: {},
    tests: assertJsonError([400], "400 Bad Request"),
  }),
];

// ============================================================
// FOLDER 03 — API 3: POST /api/admin/import-products (FR-16) — 45 TCs
// ============================================================
const batch15 = Array.from({ length: 15 }, (_, i) => ({
  name: `HW06_Bulk15_Item_${i + 1}`,
  price: 100000 + i * 10000,
  description: `Sản phẩm bulk #${i + 1}`,
  imageUrl: "https://placehold.co/300x300",
  category_id: (i % 3) + 1,
}));

const api3Items = [
  // Domain Partitions (TC-IMP-01..19)
  makeItem({
    name: "TC-IMP-01 | [Domain] Valid single product import",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: {
      products: [
        {
          name: "HW06 Single SP",
          price: 150000,
          description: "Mô tả 1",
          imageUrl: "https://placehold.co/300x300",
          category_id: 1,
        },
      ],
    },
    tests: [
      ...assertJson200(),
      `pm.test("Inserted 1 product with 0 errors", () => {`,
      `  const d = pm.response.json();`,
      `  pm.expect(d.inserted).to.eql(1);`,
      `  pm.expect(d.errors).to.be.an("array").that.is.empty;`,
      `});`,
    ],
    savedResponses: [
      makeSavedExample(
        "200 OK - Import Successful",
        { method: "POST", url: "{{baseUrl}}/api/admin/import-products" },
        "OK",
        200,
        { message: "Import hoàn tất: 1/1 sản phẩm được thêm", inserted: 1, errors: [] }
      ),
    ],
  }),
  makeItem({
    name: "TC-IMP-02 | [Domain] Valid multi-product batch (3 items)",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: {
      products: [
        { name: "HW06 Multi 1", price: 100000, description: "D1", imageUrl: "", category_id: 1 },
        { name: "HW06 Multi 2", price: 200000, description: "D2", imageUrl: "", category_id: 2 },
        { name: "HW06 Multi 3", price: 300000, description: "D3", imageUrl: "", category_id: 3 },
      ],
    },
    tests: [
      ...assertJson200(),
      `pm.test("Inserted 3 products with 0 errors", () => {`,
      `  const d = pm.response.json();`,
      `  pm.expect(d.inserted).to.eql(3);`,
      `  pm.expect(d.errors).to.be.an("array").that.is.empty;`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-IMP-03 | [Domain] Missing products key ({})",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: {},
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-IMP-04 | [Domain] products is null",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: null },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-IMP-05 | [Domain] products is string ('invalid')",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: "invalid" },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-IMP-06 | [Domain] products is object instead of array",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: { name: "SP", price: 10000 } },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-IMP-07 | [Domain] products is empty array []",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: [] },
    tests: assertJsonError([400], "400 Bad Request"),
    savedResponses: [
      makeSavedExample(
        "400 Bad Request - Empty Products Array",
        { method: "POST", url: "{{baseUrl}}/api/admin/import-products" },
        "Bad Request",
        400,
        { error: "Không có dữ liệu để import" }
      ),
    ],
  }),
  makeItem({
    name: "TC-IMP-08 | [Domain] Item missing required field name",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: [{ price: 50000, category_id: 1 }] },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-IMP-09 | [Domain] Item with empty name ''",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: [{ name: "", price: 50000, category_id: 1 }] },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-IMP-10 | [Domain] Lower boundary valid: name length 1 ('A') and price = 1",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: [{ name: "A", price: 1, category_id: 1 }] },
    tests: [
      ...assertJson200(),
      `pm.test("Lower boundary valid item inserted", () => pm.expect(pm.response.json().inserted).to.eql(1));`,
    ],
  }),
  makeItem({
    name: "TC-IMP-11 | [Domain] Upper boundary valid: name exact 255 chars",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: [{ name: "B".repeat(255), price: 10000, category_id: 1 }] },
    tests: [
      ...assertJson200(),
      `pm.test("255-char name accepted", () => pm.expect(pm.response.json().inserted).to.eql(1));`,
    ],
  }),
  makeItem({
    name: "TC-IMP-12 | [Domain] RFC 4180 description with commas, quotes, Vietnamese diacritics",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: {
      products: [
        {
          name: "HW06 RFC4180 SP",
          price: 200000,
          description: 'Mô tả "cao cấp", phiên bản 2026',
          category_id: 2,
        },
      ],
    },
    tests: [
      ...assertJson200(),
      `pm.test("RFC 4180 description imported cleanly", () => pm.expect(pm.response.json().inserted).to.eql(1));`,
    ],
  }),
  makeItem({
    name: "TC-IMP-13 | [Domain BVA] Exceeding upper boundary: name length 256 chars (> 255)",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: [{ name: "X".repeat(256), price: 10000, category_id: 1 }] },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-IMP-14 | [Domain BVA] Invalid zero price = 0",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: [{ name: "SP Zero Price", price: 0, category_id: 1 }] },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-IMP-15 | [Domain] Invalid negative price = -5000",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: [{ name: "SP Neg Price", price: -5000, category_id: 1 }] },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-IMP-16 | [Domain] Invalid non-numeric string price = 'abc'",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: [{ name: "SP Str Price", price: "abc", category_id: 1 }] },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-IMP-17 | [Domain] Invalid null/missing price",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: [{ name: "SP Null Price", price: null, category_id: 1 }] },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-IMP-18 | [Domain] Optional empty description & imageUrl defaults",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: [{ name: "HW06 Optional Empty", price: 99000, description: "", imageUrl: "", category_id: 1 }] },
    tests: [
      ...assertJson200(),
      `pm.test("Optional empty fields accepted", () => pm.expect(pm.response.json().inserted).to.eql(1));`,
    ],
  }),
  makeItem({
    name: "TC-IMP-19 | [Domain] Valid category_id = 2 (Laptop)",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: [{ name: "HW06 Cat2 Laptop", price: 15000000, category_id: 2 }] },
    tests: [
      ...assertJson200(),
      `pm.test("Valid category_id=2 inserted", () => pm.expect(pm.response.json().inserted).to.eql(1));`,
    ],
  }),

  // State Transitions & Persistence (TC-IMP-20..24)
  makeItem({
    name: "TC-IMP-20 | [State] Capture pre-import product count baseline",
    method: "GET",
    urlPath: "/api/products",
    tests: [
      ...assertJson200(),
      `pm.test("Baseline product count recorded", () => {`,
      `  const rows = pm.response.json();`,
      `  pm.expect(rows).to.be.an("array");`,
      `  pm.environment.set("preImportCount", String(rows.length));`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-IMP-21 | [State] Import 2 uniquely named products",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: {
      products: [
        { name: "HW06_ImpBatch_01", price: 510000, description: "Batch 1", imageUrl: "", category_id: 1 },
        { name: "HW06_ImpBatch_02", price: 520000, description: "Batch 2", imageUrl: "", category_id: 3 },
      ],
    },
    tests: [
      ...assertJson200(),
      `pm.test("Inserted === 2, errors === []", () => {`,
      `  const d = pm.response.json();`,
      `  pm.expect(d.inserted).to.eql(2);`,
      `  pm.expect(d.errors).to.be.an("array").that.is.empty;`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-IMP-22 | [State] Verify post-import DB count === preImportCount + 2",
    method: "GET",
    urlPath: "/api/products",
    tests: [
      ...assertJson200(),
      `pm.test("DB count incremented by exact 2 and both items exist", () => {`,
      `  const rows = pm.response.json();`,
      `  const expected = Number(pm.environment.get("preImportCount")) + 2;`,
      `  pm.expect(rows.length).to.eql(expected);`,
      `  pm.expect(rows.some(r => r.name === "HW06_ImpBatch_01" && r.price === 510000)).to.be.true;`,
      `  pm.expect(rows.some(r => r.name === "HW06_ImpBatch_02" && r.price === 520000)).to.be.true;`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-IMP-23 | [State] Import valid https imageUrl and verify retrieval",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: {
      products: [
        {
          name: "HW06_ImpImg_Check",
          price: 350000,
          description: "Image check",
          imageUrl: "https://placehold.co/300x300/png?text=HW06",
          category_id: 3,
        },
      ],
    },
    tests: [
      ...assertJson200(),
      `pm.sendRequest({ url: pm.environment.get("baseUrl") + "/api/products?search=HW06_ImpImg_Check", method: "GET", header: { "X-Student-Id": pm.environment.get("studentId") || "23120233" } }, (err, res) => {`,
      `  pm.test("Persisted item returned with exact imageUrl", () => {`,
      `    pm.expect(err).to.be.null;`,
      `    const found = res.json().find(r => r.name === "HW06_ImpImg_Check");`,
      `    pm.expect(found).to.be.an("object");`,
      `    pm.expect(found.imageUrl).to.eql("https://placehold.co/300x300/png?text=HW06");`,
      `  });`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-IMP-24 | [State] Large valid batch (15 products) completes < 2000ms",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: batch15 },
    tests: [
      ...assertJson200(),
      `pm.test("All 15 items inserted with 0 errors and latency < 2000ms", () => {`,
      `  const d = pm.response.json();`,
      `  pm.expect(d.inserted).to.eql(15);`,
      `  pm.expect(d.errors).to.be.an("array").that.is.empty;`,
      `  pm.expect(pm.response.responseTime).to.be.below(2000);`,
      `});`,
    ],
  }),

  // Security (TC-IMP-25..33)
  makeItem({
    name: "TC-IMP-25 | [Security SEC-02] Missing Authorization header returns 401",
    method: "POST",
    urlPath: "/api/admin/import-products",
    body: { products: [{ name: "NoAuth SP", price: 10000, category_id: 1 }] },
    tests: assertJsonError([401], "401 Unauthorized"),
    savedResponses: [
      makeSavedExample(
        "401 Unauthorized - Missing JWT",
        { method: "POST", url: "{{baseUrl}}/api/admin/import-products" },
        "Unauthorized",
        401,
        { error: "Unauthorized" }
      ),
    ],
  }),
  makeItem({
    name: "TC-IMP-26 | [Security SEC-02] Invalid garbage JWT returns 403",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: [{ key: "Authorization", value: "Bearer bad.jwt.token" }],
    body: { products: [{ name: "BadAuth SP", price: 10000, category_id: 1 }] },
    tests: assertJsonError([403], "403 Forbidden"),
  }),
  makeItem({
    name: "TC-IMP-27 | [Security SEC-02] Tampered JWT signature returns 403",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: [{ key: "Authorization", value: `Bearer ${TAMPERED_JWT}` }],
    body: { products: [{ name: "TamperedAuth SP", price: 10000, category_id: 1 }] },
    tests: assertJsonError([403], "403 Forbidden"),
  }),
  makeItem({
    name: "TC-IMP-28 | [Security SEC-04] Stored XSS in name (<script>alert('xss')</script>) rejected",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: [{ name: "<script>alert('xss')</script>", price: 10000, category_id: 1 }] },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-IMP-29 | [Security SEC-04] Stored XSS in description (<img src=x onerror=alert(1)>) rejected",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: {
      products: [
        { name: "HW06 XSS Desc", price: 10000, description: "<img src=x onerror=alert(1)>", category_id: 1 },
      ],
    },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-IMP-30 | [Security SEC-04] javascript: URI in imageUrl rejected",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: {
      products: [{ name: "HW06 XSS ImgUrl", price: 10000, imageUrl: "javascript:alert(1)", category_id: 1 }],
    },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-IMP-31 | [Security SEC-05] SQLi payload in name safely parameterized (table intact)",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: {
      products: [
        { name: "HW06_SQLi', 1, '', '', 1); DROP TABLE products;--", price: 10000, category_id: 1 },
      ],
    },
    tests: [
      `pm.test("Parameterized insert handles SQLi safely without 500", () => pm.expect([200, 400]).to.include(pm.response.code));`,
      `pm.sendRequest({ url: pm.environment.get("baseUrl") + "/api/products", method: "GET", header: { "X-Student-Id": pm.environment.get("studentId") || "23120233" } }, (err, res) => {`,
      `  pm.test("Products table remains intact (no DROP executed)", () => {`,
      `    pm.expect(res.code).to.eql(200);`,
      `    pm.expect(res.json().length).to.be.at.least(5);`,
      `  });`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-IMP-32 | [Security SEC-04] Malformed JSON returns 400 JSON without HTML stack trace",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: [...AUTH_ADMIN, { key: "Content-Type", value: "application/json" }],
    bodyRaw: `{"products":[{"name":"Broken"`,
    tests: assertJsonError([400], "400 Bad Request JSON"),
  }),
  makeItem({
    name: "TC-IMP-33 | [Security RFC 9110] Wrong Content-Type text/plain returns 400/415 JSON (not 500 crash)",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: [...AUTH_ADMIN, { key: "Content-Type", value: "text/plain" }],
    bodyRaw: "name,price\nSP,1000",
    tests: assertJsonError([400, 415], "400 or 415 JSON"),
  }),

  // Schema Validation (TC-IMP-34..38)
  makeItem({
    name: "TC-IMP-34 | [Schema] 200 OK strict Ajv schema (inserted >= 1, errors empty)",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: [{ name: "HW06 Schema Valid", price: 88000, description: "OK", imageUrl: "", category_id: 1 }] },
    tests: [
      ...assertJson200(),
      `pm.test("Response conforms strictly to ImportProductsResponse schema", () => {`,
      `  const Ajv = require("ajv");`,
      `  const ajv = new Ajv({ allErrors: true });`,
      `  const schema = {`,
      `    type: "object",`,
      `    required: ["message", "inserted", "errors"],`,
      `    additionalProperties: false,`,
      `    properties: {`,
      `      message: { type: "string", minLength: 1 },`,
      `      inserted: { type: "integer", minimum: 1 },`,
      `      errors: { type: "array", maxItems: 0 }`,
      `    }`,
      `  };`,
      `  const ok = ajv.validate(schema, pm.response.json());`,
      `  pm.expect(ok, JSON.stringify(ajv.errors)).to.be.true;`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-IMP-35 | [Schema] 400 error schema on empty array",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: [] },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-IMP-36 | [Schema] 401 error schema on missing token",
    method: "POST",
    urlPath: "/api/admin/import-products",
    body: { products: [{ name: "NoAuth", price: 1000, category_id: 1 }] },
    tests: assertJsonError([401], "401 Unauthorized"),
  }),
  makeItem({
    name: "TC-IMP-37 | [Schema] 403 error schema on invalid token",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: [{ key: "Authorization", value: "Bearer invalid.jwt" }],
    body: { products: [{ name: "BadAuth", price: 1000, category_id: 1 }] },
    tests: assertJsonError([403], "403 Forbidden"),
  }),
  makeItem({
    name: "TC-IMP-38 | [Schema] X-Student-Id header & persisted product matches Product schema",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: {
      products: [
        { name: "HW06_SchemaCheck_Item", price: 777000, description: "Schema OK", imageUrl: "", category_id: 2 },
      ],
    },
    tests: [
      ...assertJson200(),
      `pm.test("Request carries X-Student-Id: 23120233", () => pm.expect(pm.request.headers.get("X-Student-Id")).to.eql("23120233"));`,
      `pm.sendRequest({ url: pm.environment.get("baseUrl") + "/api/products?search=HW06_SchemaCheck_Item", method: "GET", header: { "X-Student-Id": pm.environment.get("studentId") || "23120233" } }, (err, res) => {`,
      `  pm.test("Persisted record matches strict Product schema", () => {`,
      `    const item = res.json().find(r => r.name === "HW06_SchemaCheck_Item");`,
      `    pm.expect(item).to.be.an("object");`,
      `    pm.expect(item.price).to.eql(777000);`,
      `    pm.expect(item.category_id).to.eql(2);`,
      `  });`,
      `});`,
    ],
  }),

  // Human-Extended (TC-IMP-39..45)
  makeItem({
    name: "TC-IMP-39 | [Human-Ext SEC-03 CRITICAL] Role Escalation: Normal user JWT rejected with 403",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_USER,
    body: { products: [{ name: "HW06_UserEscalation_Attempt", price: 10000, category_id: 1 }] },
    tests: assertJsonError([403], "403 Forbidden (Admin Only)"),
    savedResponses: [
      makeSavedExample(
        "403 Forbidden - Non-Admin Role Escalation Blocked",
        { method: "POST", url: "{{baseUrl}}/api/admin/import-products" },
        "Forbidden",
        403,
        { error: "Forbidden: Admin access required" }
      ),
    ],
  }),
  makeItem({
    name: "TC-IMP-40 | [Human-Ext FR-16] Atomic Rollback: mixed batch [valid, missing name] inserts 0 rows",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: {
      products: [
        { name: "HW06_RollbackMarker_A", price: 50000, category_id: 1 },
        { price: 60000, category_id: 1 },
      ],
    },
    tests: [
      ...assertJsonError([400], "400 Bad Request (Rollback)"),
      `pm.sendRequest({ url: pm.environment.get("baseUrl") + "/api/products?search=HW06_RollbackMarker_A", method: "GET", header: { "X-Student-Id": pm.environment.get("studentId") || "23120233" } }, (err, res) => {`,
      `  pm.test("FR-16 Atomic Rollback: HW06_RollbackMarker_A was NOT committed to DB", () => {`,
      `    pm.expect(res.json()).to.be.an("array").that.has.lengthOf(0);`,
      `  });`,
      `});`,
    ],
    savedResponses: [
      makeSavedExample(
        "400 Bad Request - Batch Rolled Back (FR-16)",
        { method: "POST", url: "{{baseUrl}}/api/admin/import-products" },
        "Bad Request",
        400,
        { error: "Import thất bại — toàn bộ giao dịch đã rollback", errors: ["Hàng 3: Thiếu tên sản phẩm"] }
      ),
    ],
  }),
  makeItem({
    name: "TC-IMP-41 | [Human-Ext FR-16] Atomic Rollback: mixed batch [valid, negative price] inserts 0 rows",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: {
      products: [
        { name: "HW06_RollbackMarker_B", price: 50000, category_id: 1 },
        { name: "HW06_BadPrice_Row", price: -999, category_id: 1 },
      ],
    },
    tests: [
      ...assertJsonError([400], "400 Bad Request (Rollback)"),
      `pm.sendRequest({ url: pm.environment.get("baseUrl") + "/api/products?search=HW06_RollbackMarker_B", method: "GET", header: { "X-Student-Id": pm.environment.get("studentId") || "23120233" } }, (err, res) => {`,
      `  pm.test("FR-16 Atomic Rollback: HW06_RollbackMarker_B was NOT committed to DB", () => {`,
      `    pm.expect(res.json()).to.be.an("array").that.has.lengthOf(0);`,
      `  });`,
      `});`,
    ],
  }),
  makeItem({
    name: "TC-IMP-42 | [Human-Ext Stability] Null element in array ({products:[null]}) returns 400 JSON (no 500 crash)",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: [null] },
    tests: assertJsonError([400], "400 Bad Request JSON"),
  }),
  makeItem({
    name: "TC-IMP-43 | [Human-Ext Schema] All-invalid batch (2 bad rows) returns 400, NOT 200 with inserted:0",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: [{ price: 10000 }, { name: "", price: 20000 }] },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-IMP-44 | [Human-Ext FK] category_id: 0 (silent coercion) & 9999 (non-existent FK) rejected",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: {
      products: [
        { name: "HW06_CatZero", price: 10000, category_id: 0 },
        { name: "HW06_Cat9999", price: 10000, category_id: 9999 },
      ],
    },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
  makeItem({
    name: "TC-IMP-45 | [Human-Ext Domain] Whitespace-only name ('   ') rejected with 400",
    method: "POST",
    urlPath: "/api/admin/import-products",
    headers: AUTH_ADMIN,
    body: { products: [{ name: "   ", price: 50000, category_id: 1 }] },
    tests: assertJsonError([400], "400 Bad Request"),
  }),
];

// Collection-level Pre-request Script (injects X-Student-Id: 23120233 into EVERY request!)
const collectionPrerequest = [
  `const studentId = pm.environment.get("studentId") || pm.collectionVariables.get("studentId") || "23120233";`,
  `pm.request.headers.upsert({ key: "X-Student-Id", value: studentId });`,
  `console.log("[" + studentId + "] " + pm.request.method + " " + pm.request.url.toString() + " | X-Student-Id: " + pm.request.headers.get("X-Student-Id"));`,
];

const mainCollection = {
  info: {
    _postman_id: "hw06-23120233-eshop-api-suite",
    name: "EShop_HW06_23120233 (135 API Test Cases)",
    description:
      "HW06 – API Testing Suite for EShop SUT by Nguyễn Lê Hữu Điền (23120233). Covers API 1 (GET /api/products, 45 TCs), API 2 (POST /api/cart, 45 TCs), and API 3 (POST /api/admin/import-products, 45 TCs) with X-Student-Id pre-request script, Ajv JSON Schema validation, and Saved Examples for Postman Mock Server.",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
  },
  event: [
    {
      listen: "prerequest",
      script: { type: "text/javascript", exec: collectionPrerequest },
    },
  ],
  variable: [
    { key: "baseUrl", value: "http://localhost:3000" },
    { key: "studentId", value: STUDENT_ID },
  ],
  item: [
    folder00,
    { name: "01 - API 1: GET /api/products (FR-05)", item: api1Items },
    { name: "02 - API 2: POST /api/cart (FR-07)", item: api2Items },
    { name: "03 - API 3: POST /api/admin/import-products (FR-16)", item: api3Items },
  ],
};

fs.writeFileSync(
  path.join(POSTMAN_DIR, "EShop_HW06_23120233.postman_collection.json"),
  JSON.stringify(mainCollection, null, 2),
  "utf8"
);

// ============================================================
// ENVIRONMENTS (Local & CI)
// ============================================================
function makeEnv(name, id) {
  return {
    id,
    name,
    values: [
      { key: "baseUrl", value: "http://localhost:3000", enabled: true },
      { key: "studentId", value: STUDENT_ID, enabled: true },
      { key: "adminEmail", value: "admin@eshop.com", enabled: true },
      { key: "adminPassword", value: "Admin123!", enabled: true },
      { key: "userEmail", value: "test@eshop.com", enabled: true },
      { key: "userPassword", value: "Test1234!", enabled: true },
      { key: "adminToken", value: "", enabled: true },
      { key: "userToken", value: "", enabled: true },
      { key: "cartValidToken", value: "", enabled: true },
      { key: "cartNegToken", value: "", enabled: true },
      { key: "cartStateToken", value: "", enabled: true },
      { key: "cartMergeToken", value: "", enabled: true },
      { key: "cartIsoAToken", value: "", enabled: true },
      { key: "cartIsoBToken", value: "", enabled: true },
      { key: "stateProductId", value: "", enabled: true },
      { key: "preImportCount", value: "", enabled: true },
    ],
    _postman_variable_scope: "environment",
  };
}

fs.writeFileSync(
  path.join(POSTMAN_DIR, "EShop_Local.postman_environment.json"),
  JSON.stringify(makeEnv("EShop_Local (23120233)", "hw06-env-local-23120233"), null, 2),
  "utf8"
);
fs.writeFileSync(
  path.join(POSTMAN_DIR, "EShop_CI.postman_environment.json"),
  JSON.stringify(makeEnv("EShop_CI (23120233)", "hw06-env-ci-23120233"), null, 2),
  "utf8"
);

// ============================================================
// DATA-DRIVEN COLLECTION + CSV (30 rows across all 3 APIs)
// ============================================================
const csvRows = [
  ["caseId", "apiTarget", "searchKeyword", "cartId", "cartName", "cartPrice", "cartQty", "impName", "impPrice", "impCatId", "expectedStatus", "notes"],
  ["DD-01", "API1", "iPhone", "1", "iPhone 15 Pro Max", "30000000", "1", "DD_Valid_1", "100000", "1", "200", "Exact keyword iPhone"],
  ["DD-02", "API1", "Pro", "1", "iPhone 15 Pro Max", "30000000", "1", "DD_Valid_2", "150000", "2", "200", "Partial match Pro"],
  ["DD-03", "API1", "NonExist999", "1", "iPhone 15 Pro Max", "30000000", "1", "DD_Valid_3", "200000", "3", "200", "No match empty array"],
  ["DD-04", "API1", "Bàn phím", "1", "iPhone 15 Pro Max", "30000000", "1", "DD_Valid_4", "250000", "1", "200", "Vietnamese lowercase"],
  ["DD-05", "API1", "MACBOOK", "1", "iPhone 15 Pro Max", "30000000", "1", "DD_Valid_5", "300000", "2", "200", "ASCII uppercase"],
  ["DD-06", "API1", "BÀN PHÍM", "1", "iPhone 15 Pro Max", "30000000", "1", "DD_Valid_6", "350000", "3", "200", "Vietnamese UPPERCASE bug check"],
  ["DD-07", "API1", "%", "1", "iPhone 15 Pro Max", "30000000", "1", "DD_Valid_7", "400000", "1", "200", "LIKE wildcard %"],
  ["DD-08", "API1", "_", "1", "iPhone 15 Pro Max", "30000000", "1", "DD_Valid_8", "450000", "2", "200", "LIKE wildcard _"],
  ["DD-09", "API1", "'", "1", "iPhone 15 Pro Max", "30000000", "1", "DD_Valid_9", "500000", "3", "200", "Error-based SQLi single quote"],
  ["DD-10", "API1", "NoMatch' OR '1'='1'--", "1", "iPhone 15 Pro Max", "30000000", "1", "DD_Valid_10", "550000", "1", "200", "Classic SQLi OR bypass"],
  ["DD-11", "API2", "iPhone", "1", "iPhone 15 Pro Max", "30000000", "1", "DD_Valid_11", "100000", "1", "200", "Cart valid qty=1"],
  ["DD-12", "API2", "iPhone", "2", "Samsung Galaxy S24 Ultra", "28000000", "5", "DD_Valid_12", "100000", "1", "200", "Cart valid qty=5"],
  ["DD-13", "API2", "iPhone", "3", "MacBook Pro M3", "45000000", "10", "DD_Valid_13", "100000", "1", "200", "Cart valid qty=10"],
  ["DD-14", "API2", "iPhone", "1", "iPhone 15 Pro Max", "30000000", "0", "DD_Valid_14", "100000", "1", "400", "Cart invalid qty=0"],
  ["DD-15", "API2", "iPhone", "1", "iPhone 15 Pro Max", "30000000", "-3", "DD_Valid_15", "100000", "1", "400", "Cart invalid qty=-3"],
  ["DD-16", "API2", "iPhone", "1", "iPhone 15 Pro Max", "30000000", "1.5", "DD_Valid_16", "100000", "1", "400", "Cart invalid float qty=1.5"],
  ["DD-17", "API2", "iPhone", "1", "iPhone 15 Pro Max", "1", "1", "DD_Valid_17", "100000", "1", "400", "Cart price tampering price=1"],
  ["DD-18", "API2", "iPhone", "1", "iPhone 15 Pro Max", "-100", "1", "DD_Valid_18", "100000", "1", "400", "Cart negative price"],
  ["DD-19", "API2", "iPhone", "999999", "Ghost", "100000", "1", "DD_Valid_19", "100000", "1", "404", "Cart non-existent product id"],
  ["DD-20", "API2", "iPhone", "1", "<script>alert(1)</script>", "30000000", "1", "DD_Valid_20", "100000", "1", "400", "Cart Stored XSS in name"],
  ["DD-21", "API3", "iPhone", "1", "iPhone 15 Pro Max", "30000000", "1", "DD_Imp_Valid_A", "120000", "1", "200", "Import valid item cat 1"],
  ["DD-22", "API3", "iPhone", "1", "iPhone 15 Pro Max", "30000000", "1", "DD_Imp_Valid_B", "1", "2", "200", "Import lower boundary price=1"],
  ["DD-23", "API3", "iPhone", "1", "iPhone 15 Pro Max", "30000000", "1", "DD_Imp_Valid_C", "99000000", "3", "200", "Import high price cat 3"],
  ["DD-24", "API3", "iPhone", "1", "iPhone 15 Pro Max", "30000000", "1", "", "50000", "1", "400", "Import empty name"],
  ["DD-25", "API3", "iPhone", "1", "iPhone 15 Pro Max", "30000000", "1", "   ", "50000", "1", "400", "Import whitespace name"],
  ["DD-26", "API3", "iPhone", "1", "iPhone 15 Pro Max", "30000000", "1", "DD_Imp_ZeroPrice", "0", "1", "400", "Import price=0"],
  ["DD-27", "API3", "iPhone", "1", "iPhone 15 Pro Max", "30000000", "1", "DD_Imp_NegPrice", "-5000", "1", "400", "Import negative price"],
  ["DD-28", "API3", "iPhone", "1", "iPhone 15 Pro Max", "30000000", "1", "DD_Imp_Cat0", "50000", "0", "400", "Import category_id=0"],
  ["DD-29", "API3", "iPhone", "1", "iPhone 15 Pro Max", "30000000", "1", "DD_Imp_Cat9999", "50000", "9999", "400", "Import non-existent category_id=9999"],
  ["DD-30", "API3", "iPhone", "1", "iPhone 15 Pro Max", "30000000", "1", "<script>alert(1)</script>", "50000", "1", "400", "Import Stored XSS name"],
];

function escapeCsvCell(v) {
  const s = String(v);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}
fs.writeFileSync(
  path.join(DATA_DIR, "api_data_driven.csv"),
  csvRows.map((r) => r.map(escapeCsvCell).join(",")).join("\n") + "\n",
  "utf8"
);

const ddCollection = {
  info: {
    _postman_id: "hw06-23120233-datadriven-suite",
    name: "EShop_HW06_DataDriven_23120233 (CSV 30 Rows)",
    description:
      "Data-Driven Collection designed to run with HW06/postman/data/api_data_driven.csv via Postman Collection Runner or Newman -d.",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
  },
  event: [
    {
      listen: "prerequest",
      script: { type: "text/javascript", exec: collectionPrerequest },
    },
  ],
  variable: [
    { key: "baseUrl", value: "http://localhost:3000" },
    { key: "studentId", value: STUDENT_ID },
  ],
  item: [
    makeItem({
      name: "[DD-Auth] Ensure Admin & User JWT",
      method: "POST",
      urlPath: "/api/login",
      body: { email: "{{adminEmail}}", password: "{{adminPassword}}" },
      tests: [
        `pm.test("[DD-Auth] Admin JWT ready", () => {`,
        `  pm.response.to.have.status(200);`,
        `  pm.environment.set("adminToken", pm.response.json().token);`,
        `});`,
      ],
    }),
    makeItem({
      name: "[DD-API1] Search Products from CSV ({{caseId}})",
      method: "GET",
      urlPath: "/api/products?search={{encodedSearch}}",
      prerequest: [
        `if (pm.iterationData.get("apiTarget") !== "API1") { pm.execution.skipRequest(); }`,
        `pm.variables.set("encodedSearch", encodeURIComponent(pm.iterationData.get("searchKeyword") || ""));`,
      ],
      tests: [
        `const cid = pm.iterationData.get("caseId");`,
        `pm.test(cid + " | Status 200 JSON without SQL error", () => {`,
        `  pm.response.to.have.status(200);`,
        `  pm.expect(pm.response.headers.get("Content-Type") || "").to.include("application/json");`,
        `  pm.expect(pm.response.text()).to.not.include("SQLITE_ERROR");`,
        `});`,
        `pm.test(cid + " | Expected result semantics", () => {`,
        `  const rows = pm.response.json();`,
        `  if (["DD-01","DD-02","DD-04","DD-05","DD-06"].includes(cid)) pm.expect(rows.length).to.be.at.least(1);`,
        `  else pm.expect(rows.length).to.eql(0);`,
        `});`,
      ],
    }),
    makeItem({
      name: "[DD-API2] Add to Cart from CSV ({{caseId}})",
      method: "POST",
      urlPath: "/api/cart",
      headers: AUTH_ADMIN,
      prerequest: [
        `if (pm.iterationData.get("apiTarget") !== "API2") { pm.execution.skipRequest(); }`,
        `const payload = { id: Number(pm.iterationData.get("cartId")), name: pm.iterationData.get("cartName"), price: Number(pm.iterationData.get("cartPrice")), quantity: Number(pm.iterationData.get("cartQty")) };`,
        `pm.variables.set("ddCartBody", JSON.stringify(payload));`,
      ],
      bodyRaw: "{{ddCartBody}}",
      tests: [
        `const cid = pm.iterationData.get("caseId");`,
        `const exp = Number(pm.iterationData.get("expectedStatus"));`,
        `pm.test(cid + " | Matches expected HTTP status " + exp, () => {`,
        `  if (exp === 404) pm.expect([400, 404]).to.include(pm.response.code);`,
        `  else pm.expect(pm.response.code).to.eql(exp);`,
        `});`,
      ],
    }),
    makeItem({
      name: "[DD-API3] Admin Import from CSV ({{caseId}})",
      method: "POST",
      urlPath: "/api/admin/import-products",
      headers: AUTH_ADMIN,
      prerequest: [
        `if (pm.iterationData.get("apiTarget") !== "API3") { pm.execution.skipRequest(); }`,
        `const payload = { products: [{ name: pm.iterationData.get("impName"), price: Number(pm.iterationData.get("impPrice")), description: pm.iterationData.get("notes"), imageUrl: "", category_id: Number(pm.iterationData.get("impCatId")) }] };`,
        `pm.variables.set("ddImpBody", JSON.stringify(payload));`,
      ],
      bodyRaw: "{{ddImpBody}}",
      tests: [
        `const cid = pm.iterationData.get("caseId");`,
        `const exp = Number(pm.iterationData.get("expectedStatus"));`,
        `pm.test(cid + " | Matches expected HTTP status " + exp, () => {`,
        `  pm.expect(pm.response.code).to.eql(exp);`,
        `});`,
      ],
    }),
  ],
};

// Ensure DD POST requests carry Content-Type application/json
ddCollection.item[2].request.header.push({ key: "Content-Type", value: "application/json", type: "text" });
ddCollection.item[3].request.header.push({ key: "Content-Type", value: "application/json", type: "text" });

fs.writeFileSync(
  path.join(POSTMAN_DIR, "EShop_HW06_DataDriven.postman_collection.json"),
  JSON.stringify(ddCollection, null, 2),
  "utf8"
);

console.log(
  `Built collections successfully! API1=${api1Items.length}, API2=${api2Items.length}, API3=${api3Items.length}, Total=${
    api1Items.length + api2Items.length + api3Items.length
  }, CSV rows=${csvRows.length - 1}`
);
