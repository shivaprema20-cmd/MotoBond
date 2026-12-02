import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { Product } from '../src/models/Product.js';
import { Vendor } from '../src/models/Vendor.js';
import { Roll } from '../src/models/Roll.js';
import { Transaction } from '../src/models/Transaction.js';

let mongoServer;
let app;
let testProduct;
let testVendor;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
}, 600000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Promise.all([
    Transaction.deleteMany({}),
    Roll.deleteMany({}),
    Product.deleteMany({}),
    Vendor.deleteMany({}),
  ]);

  testProduct = await Product.create({
    name: 'Acrylic Foam Emblem Tape 19mm',
    sku: 'MB-DS-1001',
    category: 'Double-Sided Foam',
    widthMm: 19,
    thickness: '0.8 mm',
    brand: 'Motobond Pro',
    standardRollLength: 100,
    purchasePrice: 25,
    sellingPrice: 34,
    minStockLevel: 150,
  });

  testVendor = await Vendor.create({
    name: 'Shreeji Polymers & Adhesives Pvt Ltd',
    contactPerson: 'Rajesh Mehta',
    phone: '+91-20-2712-4410',
    email: 'supply@shreejipolymers.in',
    address: 'Chakan MIDC Phase II, Pune',
  });
});

describe('Motobond Industries Stock Receive & Cut Business Logic', () => {
  it('receives stock, creates unique sequential roll IDs, and logs RECEIPT transactions', async () => {
    const res = await request(app).post('/api/stock/receive').send({
      productId: testProduct._id.toString(),
      vendorId: testVendor._id.toString(),
      rollCount: 3,
      lengthPerRoll: 100,
      unitCostPerMetre: 25,
      purchaseRef: 'PO-MB-9001',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.rollsCreated).toBe(3);
    expect(res.body.data.totalLengthAdded).toBe(300);

    const rollIds = res.body.data.rolls.map((r) => r.rollId);
    expect(rollIds).toEqual([
      'MB-DS-1001-0001',
      'MB-DS-1001-0002',
      'MB-DS-1001-0003',
    ]);

    const txs = await Transaction.find({ type: 'RECEIPT' });
    expect(txs).toHaveLength(3);
    expect(txs[0].lengthBefore).toBe(0);
    expect(txs[0].lengthAfter).toBe(100);

    const prodRes = await request(app).get(
      `/api/products/${testProduct._id.toString()}`
    );
    expect(prodRes.status).toBe(200);
    expect(prodRes.body.data.availableRollCount).toBe(3);
    expect(prodRes.body.data.totalAvailableMetres).toBe(300);
    expect(prodRes.body.data.isLowStock).toBe(false);
  });

  it('cuts 35 m from a 100 m roll leaving 65 m AVAILABLE, then consumes the remaining 65 m', async () => {
    const receiveRes = await request(app).post('/api/stock/receive').send({
      productId: testProduct._id.toString(),
      vendorId: testVendor._id.toString(),
      rollCount: 1,
      lengthPerRoll: 100,
      unitCostPerMetre: 25,
      purchaseRef: 'PO-MB-9002',
    });

    const roll = receiveRes.body.data.rolls[0];

    const cut1 = await request(app).post('/api/stock/cut').send({
      rollId: roll._id,
      cutLength: 35,
      note: 'Door Trim Batch A',
    });

    expect(cut1.status).toBe(200);
    expect(cut1.body.data.roll.remainingLength).toBe(65);
    expect(cut1.body.data.roll.status).toBe('AVAILABLE');
    expect(cut1.body.data.transaction.type).toBe('CUT');
    expect(cut1.body.data.transaction.lengthBefore).toBe(100);
    expect(cut1.body.data.transaction.lengthAfter).toBe(65);

    // Attempt over-cut of 70 m when only 65 m remains
    const overCut = await request(app).post('/api/stock/cut').send({
      rollId: roll._id,
      cutLength: 70,
    });
    expect(overCut.status).toBe(400);
    expect(overCut.body.success).toBe(false);

    // Cut remaining 65 m -> CONSUMED
    const cut2 = await request(app).post('/api/stock/cut').send({
      rollId: roll._id,
      cutLength: 65,
      note: 'Final consumption',
    });
    expect(cut2.status).toBe(200);
    expect(cut2.body.data.roll.remainingLength).toBe(0);
    expect(cut2.body.data.roll.status).toBe('CONSUMED');

    // Product availability should now be 0 and flagged low-stock
    const prodRes = await request(app).get(
      `/api/products/${testProduct._id.toString()}`
    );
    expect(prodRes.body.data.availableRollCount).toBe(0);
    expect(prodRes.body.data.totalAvailableMetres).toBe(0);
    expect(prodRes.body.data.isLowStock).toBe(true);
  });

  it('prevents concurrent cuts from over-deducting the same roll', async () => {
    const receiveRes = await request(app).post('/api/stock/receive').send({
      productId: testProduct._id.toString(),
      vendorId: testVendor._id.toString(),
      rollCount: 1,
      lengthPerRoll: 100,
      unitCostPerMetre: 25,
    });
    const roll = receiveRes.body.data.rolls[0];

    const [resA, resB] = await Promise.all([
      request(app).post('/api/stock/cut').send({ rollId: roll._id, cutLength: 60 }),
      request(app).post('/api/stock/cut').send({ rollId: roll._id, cutLength: 60 }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([200, 400]);

    const updatedRoll = await Roll.findById(roll._id);
    expect(updatedRoll.remainingLength).toBe(40);
    expect(updatedRoll.status).toBe('AVAILABLE');
  });

  it('requires a reason for stock adjustments and excludes damaged rolls from inventory value', async () => {
    const receiveRes = await request(app).post('/api/stock/receive').send({
      productId: testProduct._id.toString(),
      vendorId: testVendor._id.toString(),
      rollCount: 2,
      lengthPerRoll: 100,
      unitCostPerMetre: 20,
    });
    const [roll1, roll2] = receiveRes.body.data.rolls;

    // Missing note on adjustment -> 400
    const badAdjust = await request(app).post('/api/stock/adjust').send({
      rollId: roll1._id,
      newLength: 90,
      note: '',
    });
    expect(badAdjust.status).toBe(400);

    // Valid adjustment
    const goodAdjust = await request(app).post('/api/stock/adjust').send({
      rollId: roll1._id,
      newLength: 90,
      note: 'Physical audit trim reconciliation',
    });
    expect(goodAdjust.status).toBe(200);
    expect(goodAdjust.body.data.roll.remainingLength).toBe(90);
    expect(goodAdjust.body.data.transaction.type).toBe('ADJUSTMENT');

    // Mark roll2 as damaged
    const damageRes = await request(app).post('/api/stock/damage').send({
      rollId: roll2._id,
      note: 'Water ingress on outer edge',
    });
    expect(damageRes.status).toBe(200);
    expect(damageRes.body.data.roll.status).toBe('DAMAGED');
    expect(damageRes.body.data.roll.remainingLength).toBe(0);

    // Only roll1 (90m * 20 = 1800) should count toward inventory value
    const summaryRes = await request(app).get('/api/dashboard/summary');
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.kpis.totalAvailableRolls).toBe(1);
    expect(summaryRes.body.data.kpis.totalAvailableMetres).toBe(90);
    expect(summaryRes.body.data.kpis.totalInventoryValue).toBe(1800);
  });

  it('blocks stock receipt on deactivated products while retaining transaction history', async () => {
    await request(app).post('/api/stock/receive').send({
      productId: testProduct._id.toString(),
      vendorId: testVendor._id.toString(),
      rollCount: 1,
      lengthPerRoll: 50,
      unitCostPerMetre: 20,
    });

    const delRes = await request(app).delete(
      `/api/products/${testProduct._id.toString()}`
    );
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.isActive).toBe(false);

    const failReceive = await request(app).post('/api/stock/receive').send({
      productId: testProduct._id.toString(),
      vendorId: testVendor._id.toString(),
      rollCount: 1,
      lengthPerRoll: 50,
      unitCostPerMetre: 20,
    });
    expect(failReceive.status).toBe(400);

    const txRes = await request(app).get(
      `/api/transactions?productId=${testProduct._id.toString()}`
    );
    expect(txRes.status).toBe(200);
    expect(txRes.body.data.items).toHaveLength(1);
  });
});
