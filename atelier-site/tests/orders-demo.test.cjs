const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function setup(initial = []) {
  let orders = structuredClone(initial);
  let writes = 0;
  const context = {
    window: {
      AtelierClock: { DEMO_DATE: '2026-12-04' },
      AtelierSession: { get: () => ({ company: 'Entreprise cliente' }) },
    },
    AtelierData: {
      preference: () => structuredClone(orders),
      savePreference: async (_, value) => { writes++; orders = structuredClone(value); },
    },
  };
  context.window.AtelierData = context.AtelierData;
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/orders.js'), 'utf8'), context);
  return { api: context.window.AtelierOrders, writes: () => writes, stored: () => orders };
}

test('delivered example is opt-in, dated consistently, and available even without previous orders', () => {
  const { api, writes } = setup();
  assert.equal(api.list().length, 0);
  const list = api.list({ includeSamples: false, includeDemoDelivered: true });
  assert.equal(list.length, 1);
  const demo = list[0];
  assert.equal(demo.demo, true);
  assert.equal(demo.status, 'livree');
  assert.equal(demo.deliveredAt, '2026-12-01');
  assert.equal(demo.quantity, '50 ml');
  assert.equal(demo.history.length, 4);
  assert.ok(demo.history.every((event, index) => !index || event.date >= demo.history[index - 1].date));
  assert.equal(demo.history.at(-1).date, demo.deliveredAt);
  assert.equal(demo.projectId, null);
  assert.equal(demo.address.company, 'Maison de démonstration');
  assert.equal(writes(), 0);
});

test('showing the delivered example preserves the existing client orders without duplicates', () => {
  const original = [{ id: 'real-order', number: 'GA-2026-0148', reference: 'Yara Tous', status: 'preparation', orderedAt: '2026-12-03' }];
  const { api, stored, writes } = setup(original);
  for (let i = 0; i < 3; i++) {
    const list = api.list({ includeDemoDelivered: true });
    assert.equal(list.length, 2);
    assert.equal(list.filter(o => o.demo).length, 1);
    assert.equal(list.find(o => o.id === 'real-order').status, 'preparation');
  }
  assert.deepEqual(stored(), original);
  assert.equal(writes(), 0);
});

test('the demo cannot be added to preferences or updated as a real order', async () => {
  const { api, writes, stored } = setup();
  const demo = api.list({ includeDemoDelivered: true })[0];
  assert.equal(await api.add(demo), null);
  assert.equal(await api.add({ id: demo.id, reference: 'Fake real order' }), null);
  assert.equal(api.update(demo.id, { status: 'preparation' }), null);
  assert.equal(writes(), 0);
  assert.equal(stored().length, 0);
  assert.equal(api.list({ includeDemoDelivered: true })[0].status, 'livree');
});

test('ordinary orders can still be saved and found without the example', async () => {
  const { api, writes } = setup();
  await api.add({ id: 'new-order', reference: 'Commande client', status: 'preparation' });
  assert.equal(writes(), 1);
  assert.equal(api.find('new-order').reference, 'Commande client');
  assert.equal(api.list().length, 1);
  assert.equal(api.list({ includeDemoDelivered: true }).length, 2);
});
