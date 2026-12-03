const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function loadApi(config, session = { access_token: "test-token" }) {
  const calls = [];
  const window = { AtelierConfig: config };
  vm.runInNewContext(readFileSync(path.join(__dirname, "../js/api.js"), "utf8"), {
    window,
    AbortSignal,
    URL,
    document: { addEventListener() {} },
    supabaseClient: { auth: { getSession: async () => ({ data: { session } }) } },
    AtelierStore: { rejectedBlends: () => [] },
    fetch: async (url, options) => {
      calls.push({ url, options });
      return { ok: true, json: async () => ({}) };
    },
  });
  return { api: window.AtelierAPI, calls };
}

test("production sends the session to all three same-origin endpoints", async () => {
  const { api, calls } = loadApi({
    publicDeployment: true, chatUrl: "/api", sensoryChatUrl: "/sensory-api",
    chatTimeoutMs: 1000, importTimeoutMs: 1000,
  });
  await api.chat({}, null);
  await api.sensoryChat({});
  await api.sensoryBrief({ name: "brief.txt" });
  assert.deepEqual(calls.map(({ url }) => url), ["/api/atelier/chat", "/sensory-api/atelier/chat", "/sensory/brief"]);
  for (const { options } of calls) assert.equal(options.headers.Authorization, "Bearer test-token");
});

test("production rejects sensory search without a session", async () => {
  const { api, calls } = loadApi({ publicDeployment: true, sensoryChatUrl: "/sensory-api" }, null);
  await assert.rejects(api.sensoryChat({}), /Reconnectez-vous/);
  assert.equal(calls.length, 0);
});

test("the legacy external Christelle connection receives no Supabase token", async () => {
  const { api, calls } = loadApi({ christelleRagEnabled: true, chatUrl: "https://rag.example", chatTimeoutMs: 1000 }, null);
  await api.chat({}, null);
  assert.equal(calls[0].options.headers.Authorization, undefined);
});

test("an external sensory URL is rejected before sending a request", async () => {
  const { api, calls } = loadApi({ publicDeployment: true, sensoryChatUrl: "https://rag.example" });
  await assert.rejects(api.sensoryChat({}), /sur ce site/);
  assert.equal(calls.length, 0);
});

test("split deployment sends the token only to the configured Atelier API", async () => {
  const { api, calls } = loadApi({
    publicDeployment: true, apiUrl: "https://atelier-api.example", chatUrl: "https://legacy-rag.example",
    chatTimeoutMs: 1000,
  });
  await api.chat({}, null);
  assert.equal(calls[0].url, "https://atelier-api.example/atelier/chat");
  assert.equal(calls[0].options.headers.Authorization, "Bearer test-token");
});
