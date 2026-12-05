var test = require('node:test');
var assert = require('node:assert/strict');

var orders = require('../lib/orders');
var dates = require('../lib/dates');
var ledger = require('../lib/ledger');

function orderDb() {
  return {
    orders: [
      { id: 1, date: '15/03/2022' },
      { id: 2, date: '30/01/2022' },
      { id: 3, date: '28/12/2021' }
    ]
  };
}

function orderIds(filters) {
  return orders.list(orderDb(), filters).map(function (order) {
    return order.id;
  });
}

function ledgerDb() {
  return {
    customers: [
      { id: 1, name: 'Meera', openingBalance: 0, totalBilled: 2432.01, totalSettled: 1200, balance: 1232.01 }
    ],
    settlements: [],
    nextSettlementId: 501
  };
}

test('CURRENT BEHAVIOUR: order history sorts newest first', function () {
  assert.deepEqual(orderIds(), [1, 2, 3]);
});

test('CURRENT BEHAVIOUR: date-picker bounds filter dates across months and years', function () {
  assert.deepEqual(orderIds({ from: '2022-01-01' }), [1, 2]);
  assert.deepEqual(orderIds({ to: '2022-01-30' }), [2, 3]);
  assert.deepEqual(orderIds({ from: '2022-01-01', to: '2022-01-30' }), [2]);
});

test('CURRENT BEHAVIOUR: normalizeDateKey returns year-first keys for both formats', function () {
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '2022-03-15');
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: a numeric settlement leaves a balance of 732.01', function () {
  var db = ledgerDb();
  var result = ledger.recordSettlement(db, 1, 500);

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.deepEqual(db.settlements, [result.settlement]);
  assert.equal(db.nextSettlementId, 502);
});

test('CURRENT BEHAVIOUR: a string settlement leaves a numeric balance of 732.01', function () {
  var db = ledgerDb();
  var result = ledger.recordSettlement(db, 1, '500');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.deepEqual(db.settlements, [result.settlement]);
});

test('CURRENT BEHAVIOUR: zero and negative settlements are rejected without changes', function () {
  [0, -500].forEach(function (amount) {
    var db = ledgerDb();
    assert.equal(ledger.recordSettlement(db, 1, amount).ok, false);
    assert.deepEqual(db, ledgerDb());
  });
});

test('CURRENT BEHAVIOUR: a non-numeric settlement is rejected without changes', function () {
  var db = ledgerDb();
  assert.equal(ledger.recordSettlement(db, 1, 'invalid').ok, false);
  assert.deepEqual(db, ledgerDb());
});

test('order history and Khata settlements agree with the dates and amounts entered', function () {
  var db = ledgerDb();
  var payment = ledger.recordSettlement(db, 1, '500');

  assert.deepEqual({
    history: orderIds(),
    january: orderIds({ from: '2022-01-01', to: '2022-01-30' }),
    dateKey: dates.normalizeDateKey('30/01/2022'),
    totalSettled: payment.customer.totalSettled,
    balance: payment.customer.balance
  }, {
    history: [1, 2, 3],
    january: [2],
    dateKey: '2022-01-30',
    totalSettled: 1700,
    balance: 732.01
  });

  assert.equal(dates.getFiscalYear('31/03/2022'), 'FY21-22');
  assert.equal(dates.getFiscalYear('2022-04-01'), 'FY22-23');

  [NaN, Infinity, 'Infinity', true, [500]].forEach(function (amount) {
    var invalidDb = ledgerDb();
    assert.equal(ledger.recordSettlement(invalidDb, 1, amount).ok, false);
    assert.deepEqual(invalidDb, ledgerDb());
  });
});
