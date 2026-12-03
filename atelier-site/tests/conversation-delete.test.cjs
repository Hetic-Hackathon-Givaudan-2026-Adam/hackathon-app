const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const source = (file) => fs.readFileSync(path.join(__dirname, "../js", file), "utf8");
const id = "20000000-0000-0000-0000-000000000001";
const client = { id: "client-a", role: "client" };

function server({ status = "draft", stateStatus = "draft", owner = client.id } = {}) {
  const db = {
    rows: [{ id, name: "Test", client_id: owner, status, state: { status: stateStatus } }],
    messages: [{ project_id: id }, { project_id: "another-project" }],
    session: { user: client },
    calls: 0,
    async rpc(name, args) {
      this.calls++;
      assert.equal(name, "atelier_delete_conversation");
      assert.deepEqual({ ...args }, { project: id });
      if (this.respond) return this.respond();
      const row = this.rows.find((p) => p.id === args.project);
      if (row?.client_id !== this.session.user.id || row.status !== "draft"
          || !["draft", "proposed"].includes(row.state.status ?? "draft")) {
        return { error: { code: "P0002" } };
      }
      this.rows = [];
      this.messages = this.messages.filter((m) => m.project_id !== id);
      return { data: null, error: null };
    },
  };
  return db;
}

async function page(db) {
  const context = {
    window: {},
    AtelierSession: { ready: Promise.resolve(client), get: () => client, renderMessagesBadge() {} },
    supabaseClient: {
      auth: { getSession: async () => ({ data: { session: db.session } }) },
      rpc: db.rpc.bind(db),
      from(table) {
        return { select: () => ({
          order: () => {
            const result = { data: structuredClone(table === "projects" ? db.rows : db.messages) };
            return table === "projects" && db.delayRead ? db.delayRead(result) : result;
          },
          eq: () => ({ maybeSingle: () => ({ data: null }) }),
        }) };
      },
    },
  };
  vm.runInNewContext(source("data.js"), context);
  const data = context.window.AtelierData;
  await data.ready;
  return data;
}

for (const status of ["draft", "proposed", null]) {
  test(`deletes an owned draft with state status ${status} and stays deleted on a new page`, async () => {
    const db = server({ stateStatus: status });
    const data = await page(db);
    assert.ok(data.canDeleteConversation(data.projects()[0]));
    await data.deleteConversation(id);
    assert.equal(db.calls, 1);
    assert.equal(data.projects().length, 0);
    assert.equal(data.messages().length, 1);
    assert.equal((await page(db)).projects().length, 0);
  });
}

test("invalid UUID and expired session leave the project visible without issuing the RPC", async () => {
  const db = server();
  const data = await page(db);
  await assert.rejects(data.deleteConversation("invalid"), /invalide/);
  db.session = null;
  await assert.rejects(data.deleteConversation(id), /session a expiré/);
  assert.equal(db.calls, 0);
  assert.equal(data.projects().length, 1);
});

for (const options of [{ status: "pending" }, { status: "in_progress", stateStatus: "proposed" },
  { stateStatus: "expert" }, { stateStatus: "" }, { owner: "client-b" }]) {
  test(`ineligible project has no delete action and cannot issue RPC (${JSON.stringify(options)})`, async () => {
    const db = server(options);
    const data = await page(db);
    assert.ok(!data.canDeleteConversation(data.projects()[0]));
    await assert.rejects(data.deleteConversation(id), /introuvable, déjà engagée ou inaccessible/);
    assert.equal(db.calls, 0);
    assert.equal(data.projects().length, 1);
  });
}

for (const [result, message] of [
  [{ status: 403, error: { code: "42501" } }, /Permission refusée/],
  [{ status: 401, error: { code: "PGRST301" } }, /session a expiré/],
  [{ status: 0, error: { message: "Failed to fetch" } }, /connexion au serveur a échoué/],
  [{ error: { code: "PGRST202" } }, /indisponible sur le serveur/],
]) {
  test(`RPC error keeps the project visible and gives actionable feedback (${message})`, async () => {
    const db = server();
    const data = await page(db);
    db.respond = () => result;
    await assert.rejects(data.deleteConversation(id), message);
    assert.equal(db.calls, 1);
    assert.equal(data.projects().length, 1);
  });
}

for (const change of [{ status: "pending" }, { client_id: "client-b" }]) {
  test(`server rejects a project that became ineligible since loading (${JSON.stringify(change)})`, async () => {
    const db = server();
    const data = await page(db);
    Object.assign(db.rows[0], change);
    await assert.rejects(data.deleteConversation(id), /introuvable ou déjà engagée/);
    assert.equal(db.calls, 1);
    assert.equal(data.projects().length, 1);
  });
}

test("a second request is blocked while the first is waiting for server confirmation", async () => {
  const db = server();
  const data = await page(db);
  let confirm;
  db.respond = () => new Promise((resolve) => { confirm = resolve; });
  const pending = data.deleteConversation(id);
  await assert.rejects(data.deleteConversation(id), /déjà en cours/);
  assert.equal(data.projects().length, 1);
  confirm({ error: null });
  await pending;
  assert.equal(db.calls, 1);
  assert.equal(data.projects().length, 0);
});

test("a read started before deletion cannot restore the removed project or its messages", async () => {
  const db = server();
  const data = await page(db);
  let finishRead;
  db.delayRead = (result) => new Promise((resolve) => { finishRead = () => resolve(result); });
  const loading = data.load();
  await Promise.resolve();
  await data.deleteConversation(id);
  finishRead();
  await loading;
  assert.equal(data.projects().length, 0);
  assert.equal(data.messages().length, 1);
});

// Exercise Nota's actual click handlers with the browser's original event path,
// which still contains the menu after replaceChildren detaches the clicked button.
test("Nota keeps the confirmation open after bubbling, supports cancel, and refreshes after success", async () => {
  function element(tag, attributes = {}, ...children) {
    return {
      tag, attributes, children, hidden: attributes.hidden, listeners: {}, style: {},
      offsetWidth: 200, offsetHeight: 100,
      addEventListener(name, fn) { this.listeners[name] = fn; },
      append(...nodes) { this.children.push(...nodes); },
      replaceChildren(...nodes) { this.children = nodes; },
      querySelector(selector) {
        return this.children.find((child) =>
          selector === "button" ? child.tag === "button" : child.attributes?.class === selector.slice(1));
      },
      setAttribute() {},
      focus() {},
    };
  }
  const db = server();
  const data = await page(db);
  const document = element("document");
  document.body = element("body");
  const feedback = element("p");
  const historyEl = { querySelector: () => element("div") };
  const button = {
    ...element("button"), isConnected: true,
    closest: () => ({ classList: { add() {}, remove() {} } }),
    getBoundingClientRect: () => ({ left: 10, top: 10, bottom: 20 }),
  };
  let restarted = 0;
  let rendered = 0;
  const context = {
    h: element, document, historyEl, window: { ...element("window"), innerWidth: 800, innerHeight: 600 },
    AtelierData: data, state: { projectId: id }, resumeId: null,
    newProject: () => { restarted++; }, renderHistory: () => { rendered++; }, $: () => feedback,
    project: data.projects()[0], button,
  };
  const chat = source("creer-projet.js");
  const menuCode = chat.slice(chat.indexOf("  const ICON_MORE"), chat.indexOf("  function toggleSearch"));
  vm.runInNewContext(menuCode + "\nopenMenu(project, button);", context);
  const [menu] = document.body.children;
  function showConfirmation() {
    const remove = menu.children[1];
    remove.listeners.click();
    document.listeners.click({ target: remove, composedPath: () => [remove, menu, document.body, document] });
    assert.equal(menu.hidden, false);
    return menu.children[0].children.at(-1).children;
  }
  const [cancel] = showConfirmation();
  cancel.listeners.click();
  assert.equal(menu.hidden, true);
  assert.equal(db.calls, 0);
  assert.equal(data.projects().length, 1);

  vm.runInNewContext("openMenu(project, button);", context);
  const [, confirm] = showConfirmation();
  const pending = confirm.listeners.click();
  assert.equal(confirm.disabled, true);
  await confirm.listeners.click();
  await pending;
  assert.equal(menu.hidden, true);
  assert.equal(db.calls, 1);
  assert.equal(data.projects().length, 0);
  assert.equal(restarted, 1);
  assert.equal(rendered, 0);
  assert.match(feedback.textContent, /a été supprimée/);
});

test("Mes projets confirms permanent deletion, reports a refusal and refreshes after a successful retry", async () => {
  const db = server({ stateStatus: "proposed" });
  const data = await page(db);
  const elements = new Map();
  function getElementById(key) {
    if (!elements.has(key)) {
      elements.set(key, {
        listeners: {},
        addEventListener(name, fn) { this.listeners[name] = fn; },
        focus() {},
        showModal() { this.open = true; },
        close() { this.open = false; },
      });
    }
    return elements.get(key);
  }
  let renders = 0;
  const context = {
    document: { getElementById }, AtelierData: data, project: data.projects()[0],
    currentFilter: "active", chips: [],
    renderLists: () => { renders++; }, updateCounts() {}, applyFilter() {},
  };
  const script = source("projets.js");
  vm.runInNewContext(script.slice(script.indexOf("  const feedback"), script.indexOf("  /* ---------------- Toast"))
    + "\nconfirmDelete(project, true);", context);
  const dialog = getElementById("delete-project-dialog");
  const confirm = getElementById("delete-project-confirm");
  assert.equal(dialog.open, true);
  assert.equal(confirm.textContent, "Supprimer");
  getElementById("delete-project-cancel").listeners.click();
  assert.equal(dialog.open, false);
  assert.equal(db.calls, 0);

  vm.runInNewContext("confirmDelete(project, true);", context);
  db.respond = () => ({ status: 403, error: { code: "42501" } });
  await confirm.listeners.click();
  assert.equal(dialog.open, true);
  assert.equal(confirm.disabled, false);
  assert.equal(data.projects().length, 1);
  assert.match(getElementById("delete-project-error").textContent, /Permission refusée/);
  assert.equal(renders, 0);

  db.respond = null;
  const pending = confirm.listeners.click();
  assert.equal(confirm.disabled, true);
  await confirm.listeners.click();
  await pending;
  assert.equal(dialog.open, false);
  assert.equal(db.calls, 2);
  assert.equal(data.projects().length, 0);
  assert.equal(renders, 1);
  assert.match(getElementById("projects-feedback").textContent, /a été supprimée/);
});
