var test = require('node:test');
var assert = require('node:assert/strict');

var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

function item(name, price, qty, hsn, gstRate) {
  return { name: name, price: price, qty: qty, hsn: hsn, gstRate: gstRate };
}

function invoiceSummary(figures) {
  return {
    subtotal: figures.subtotal,
    discount: figures.discount,
    tax: figures.tax,
    cgst: figures.cgst,
    sgst: figures.sgst,
    total: figures.total,
    lineGst: figures.rows.map(function (row) {
      return [row.gstPercent, row.lineTax];
    })
  };
}

var cappedOrder = {
  id: 1004,
  coupon: 'SAVE10',
  items: [item('Rice', 280, 4, '1006'), item('Ghee', 560, 2, '0405')]
};

test('CURRENT BEHAVIOUR: #1001 uses the 5% and 12% HSN slabs', function () {
  var order = {
    id: 1001,
    coupon: '',
    items: [item('Rice', 100, 2, '1006'), item('Ghee', 300, 1, '0405')]
  };
  var checkout = pricing.computeTotals(order.items, order.coupon);
  var figures = invoice.computeInvoiceFigures(order);

  assert.equal(checkout.total, 546);
  assert.deepEqual(invoiceSummary(figures), {
    subtotal: 500, discount: 0, tax: 46, cgst: 23, sgst: 23, total: 546,
    lineGst: [[5, 10], [12, 36]]
  });
});

test('CURRENT BEHAVIOUR: #1002 applies SAVE10 before GST', function () {
  var order = {
    id: 1002,
    coupon: 'SAVE10',
    items: [item('Rice', 250, 2, '1006'), item('Tea', 500, 1, '0902')]
  };
  var checkout = pricing.computeTotals(order.items, order.coupon);
  var figures = invoice.computeInvoiceFigures(order);

  assert.equal(checkout.discount, 100);
  assert.equal(checkout.total, 1003.50);
  assert.deepEqual(invoiceSummary(figures), {
    subtotal: 1000, discount: 100, tax: 103.50, cgst: 51.75, sgst: 51.75, total: 1003.50,
    lineGst: [[5, 22.50], [18, 81]]
  });
});

test('CURRENT BEHAVIOUR: #1004 caps SAVE10 at 150 on a 2240 subtotal', function () {
  var checkout = pricing.computeTotals(cappedOrder.items, cappedOrder.coupon);
  var figures = invoice.computeInvoiceFigures(cappedOrder);

  assert.equal(checkout.discount, 150);
  assert.equal(checkout.total, 2267.65);
  assert.deepEqual(invoiceSummary(figures), {
    subtotal: 2240, discount: 150, tax: 177.65, cgst: 88.83, sgst: 88.82, total: 2267.65,
    lineGst: [[5, 52.25], [12, 125.40]]
  });
});

test('CURRENT BEHAVIOUR: #1008 matches checkout for 18% items without a coupon', function () {
  var order = {
    id: 1008,
    coupon: '',
    items: [item('Tea', 125, 2, '0902'), item('Coffee', 350, 1, '0901', 18)]
  };
  var checkout = pricing.computeTotals(order.items, order.coupon);
  var figures = invoice.computeInvoiceFigures(order);

  assert.equal(checkout.total, 708);
  assert.deepEqual(invoiceSummary(figures), {
    subtotal: 600, discount: 0, tax: 108, cgst: 54, sgst: 54, total: 708,
    lineGst: [[18, 45], [18, 63]]
  });
});

test('invoice matches checkout line GST and totals for a capped mixed-slab order', function () {
  var checkout = pricing.computeTotals(cappedOrder.items, cappedOrder.coupon);
  var order = Object.assign({}, cappedOrder, { total: checkout.total });
  var figures = invoice.computeInvoiceFigures(order);

  assert.deepEqual(invoiceSummary(figures), {
    subtotal: checkout.subtotal,
    discount: checkout.discount,
    tax: checkout.tax,
    cgst: checkout.cgst,
    sgst: checkout.sgst,
    total: checkout.total,
    lineGst: checkout.lines.map(function (line) {
      return [line.gstPercent, line.tax];
    })
  });
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);
});
