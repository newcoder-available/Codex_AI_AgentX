var test = require('node:test');
var assert = require('node:assert/strict');

var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 1, sku: 'RICE', name: 'Rice', hsn: '1006', price: 100, stock: stock, reserved: reserved };
}

function orderItem(p, qty) {
  return { id: p.id, sku: p.sku, name: p.name, hsn: p.hsn, price: p.price, qty: qty };
}

function stockState(p) {
  return { stock: p.stock, reserved: p.reserved };
}

test('CURRENT BEHAVIOUR: checking one unit allows the last sellable unit', function () {
  var p = product(1, 0);

  assert.deepEqual(inventory.check([p], [orderItem(p, 1)]), { ok: true });
});

test('CURRENT BEHAVIOUR: checking two units rejects an order with one sellable unit', function () {
  var p = product(1, 0);

  assert.deepEqual(inventory.check([p], [orderItem(p, 2)]), {
    ok: false, msg: 'Rice is out of stock (1 sellable available)'
  });
});

test('CURRENT BEHAVIOUR: checking zero units passes with one sellable unit', function () {
  var p = product(1, 0);

  assert.deepEqual(inventory.check([p], [orderItem(p, 0)]), { ok: true });
});

test('CURRENT BEHAVIOUR: three reserved units leave exactly one unit available for sale', function () {
  var p = product(4, 3);

  assert.equal(inventory.getSellableStock(p), 1);
  assert.deepEqual(inventory.check([p], [orderItem(p, 1)]), { ok: true });
  assert.equal(inventory.check([p], [orderItem(p, 2)]).ok, false);
});

test('CURRENT BEHAVIOUR: cancelling a pending order restores physical stock', function () {
  var p = product(4, 2);
  var order = { id: 1001, status: 'pending', paymentMode: 'cash', items: [orderItem(p, 1)] };
  var db = { products: [p], orders: [order] };
  var before = stockState(p);

  inventory.reserve(db.products, order.items);
  var afterReserve = stockState(p);
  var cancelled = orders.cancel(db, order.id, 'Characterization');
  var afterCancel = stockState(p);

  assert.deepEqual(before, { stock: 4, reserved: 2 });
  assert.deepEqual(afterReserve, { stock: 3, reserved: 2 });
  assert.equal(cancelled.ok, true);
  assert.equal(order.status, 'cancelled');
  assert.deepEqual(afterCancel, { stock: 4, reserved: 2 });
});

test('checkout sells the exact available quantity and cancellation restores it once', function () {
  var p = product(4, 2);
  var items = [orderItem(p, 1), orderItem(p, 1)];
  var order = { id: 1001, status: 'pending', paymentMode: 'cash', items: items };
  var db = { products: [p], orders: [order] };
  var exact = inventory.check(db.products, [orderItem(p, 2)]);
  var splitExact = inventory.check(db.products, items);
  var overLimit = inventory.check(db.products, items.concat(orderItem(p, 1)));

  inventory.reserve(db.products, order.items);
  var afterReserve = stockState(p);
  var cancelled = orders.cancel(db, order.id, 'Inventory regression');
  var afterCancel = stockState(p);
  var retry = orders.cancel(db, order.id, 'Second cancellation');

  assert.deepEqual({
    exact: exact.ok,
    splitExact: splitExact.ok,
    overLimit: overLimit.ok,
    afterReserve: afterReserve,
    cancelled: cancelled.ok,
    afterCancel: afterCancel,
    retry: retry.ok,
    afterRetry: stockState(p)
  }, {
    exact: true,
    splitExact: true,
    overLimit: false,
    afterReserve: { stock: 2, reserved: 2 },
    cancelled: true,
    afterCancel: { stock: 4, reserved: 2 },
    retry: false,
    afterRetry: { stock: 4, reserved: 2 }
  });
});
