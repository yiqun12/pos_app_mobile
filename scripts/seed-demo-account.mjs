/**
 * Seed demo stores + linked orders/notifications for a Firebase Auth account.
 *
 * Usage:
 *   SEED_EMAIL=you@example.com SEED_PASSWORD=secret npm run seed:demo
 *
 * Idempotent: uses fixed doc IDs (demo-sp-*, demo-pending-*) and clears them before re-seed.
 */

import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { getFirestore } from "firebase/firestore";
import {
  DEMO_STORES,
  buildStoreDocument,
  getMenuItemMap,
  getTables,
} from "./demo-seed/stores.mjs";

const firebaseConfig = {
  apiKey: "AIzaSyCw8WmZfhBIuYJVw34gTE6LlEfOE0e1Dqo",
  authDomain: "eatify-22231.firebaseapp.com",
  projectId: "eatify-22231",
  storageBucket: "eatify-22231.appspot.com",
  messagingSenderId: "579212375301",
  appId: "1:579212375301:web:c29702497965d6e376f36c",
};

const email = process.env.SEED_EMAIL;
const password = process.env.SEED_PASSWORD;

if (!email || !password) {
  console.error("Set SEED_EMAIL and SEED_PASSWORD environment variables.");
  process.exit(1);
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

function formatWebDate(date = new Date()) {
  const iso = date.toISOString();
  return `${iso.slice(0, 10)}-${iso.slice(11, 13)}-${iso.slice(14, 16)}-${iso.slice(17, 19)}-${iso.slice(20, 22)}`;
}

function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

function buildCartProduct(menuItem, quantity, countSeed) {
  const unit = Number(menuItem.subtotal ?? menuItem.price ?? 0);
  const count = String(countSeed);
  const image = menuItem.imageUrl ?? menuItem.image;
  return {
    id: menuItem.id,
    name: menuItem.name,
    CHI: menuItem.CHI,
    subtotal: String(unit),
    price: unit,
    quantity,
    count,
    itemTotalPrice: roundMoney(unit * quantity),
    attributesArr: menuItem.attributesArr ?? {},
    attributeSelected: {},
    imageUrl: image,
    image: image,
  };
}

function buildTableTimingCartProduct(menuItem, countSeed, startedMinutesAgo = 35) {
  const startedAt = Date.now() - startedMinutesAgo * 60 * 1000;
  const hourlyRate = Number(menuItem.subtotal ?? menuItem.price ?? 0);
  const count = String(countSeed);
  const image = menuItem.imageUrl ?? menuItem.image;
  return {
    id: menuItem.id,
    name: menuItem.name,
    CHI: menuItem.CHI,
    subtotal: String(hourlyRate),
    price: hourlyRate,
    quantity: 1,
    count,
    itemTotalPrice: roundMoney(hourlyRate),
    attributesArr: menuItem.attributesArr ?? {},
    attributeSelected: { 开台商品: [`开台时间-${startedAt}`] },
    imageUrl: image,
    image,
    isTableItem: true,
    tableTimingStartedAt: startedAt,
    tableTimingBasePrice: hourlyRate,
    tableTimingBillingRule: "first_40min_30min_or_hour_then_10min",
    tableRemarks: "",
  };
}

function buildLiveTableProducts(definition, live, countBase) {
  const menuById = getMenuItemMap(definition);
  const products = [];
  let index = 0;
  if (live.timingItemId) {
    const timingItem = menuById.get(live.timingItemId);
    if (timingItem) {
      products.push(
        buildTableTimingCartProduct(timingItem, countBase + index, live.startedMinutesAgo ?? 35)
      );
      index += 1;
    }
  }
  if (live.lines?.length) {
    products.push(...buildCartLines(definition, live.lines, countBase + index + 1));
  }
  return products;
}

function buildCartLines(definition, lines, countBase) {
  const menuById = getMenuItemMap(definition);
  return lines.map((line, index) => {
    const menuItem = menuById.get(line.itemId);
    if (!menuItem) {
      throw new Error(`Missing menu item ${line.itemId} in ${definition.storeId}`);
    }
    return buildCartProduct(menuItem, line.qty, countBase + index);
  });
}

function buildPendingItems(products) {
  return products.map((product) => ({
    id: product.id,
    name: product.name,
    CHI: product.CHI,
    quantity: product.quantity ?? 1,
    price: product.price,
    subtotal: product.subtotal,
    imageUrl: product.imageUrl,
    image: product.image,
  }));
}

function summarizeOrder(products, taxRatePercent) {
  const subtotal = roundMoney(
    products.reduce((sum, product) => sum + Number(product.itemTotalPrice ?? 0), 0)
  );
  const tax = roundMoney(subtotal * (taxRatePercent / 100));
  const total = roundMoney(subtotal + tax);
  return { subtotal, tax, total };
}

function buildReceiptData(products) {
  return JSON.stringify(
    products.map((product) => ({
      name: product.CHI ? `${product.name} / ${product.CHI}` : product.name,
      quantity: product.quantity ?? 1,
      subtotal: String(product.subtotal ?? product.price ?? 0),
      itemTotalPrice: product.itemTotalPrice,
      id: product.id,
    }))
  );
}

function paymentMethodTypes(channel) {
  if (channel === "Split Payment") return ["Split_Payment"];
  if (channel === "Unpaid") return ["Mark_as_Unpaid"];
  if (channel === "POS Machine") return ["card"];
  return ["Paid_by_Cash"];
}

async function deleteDocsWithPrefix(uid, storeId, subCollection, prefix) {
  const colRef = collection(
    db,
    "stripe_customers",
    uid,
    "TitleLogoNameContent",
    storeId,
    subCollection
  );
  const snap = await getDocs(colRef);
  const toDelete = snap.docs.filter((d) => d.id.startsWith(prefix));
  if (toDelete.length === 0) return 0;

  let deleted = 0;
  for (let i = 0; i < toDelete.length; i += 400) {
    const batch = writeBatch(db);
    toDelete.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
    deleted += Math.min(400, toDelete.length - i);
  }
  return deleted;
}

async function seedStore(uid, definition, options) {
  const { storeId } = definition;
  const storeRef = doc(db, "stripe_customers", uid, "TitleLogoNameContent", storeId);
  const exists = (await getDoc(storeRef)).exists();

  if (exists && !options.updateExisting) {
    console.log(`  skip store (exists): ${storeId}`);
    return { storeId, skipped: true };
  }

  const tables = getTables(definition);
  const storeDoc = buildStoreDocument(uid, definition);
  await setDoc(storeRef, storeDoc, { merge: true });
  console.log(`  ${exists ? "updated" : "created"} store: ${definition.input.storeNameCHI} (${storeId})`);

  if (options.resetDemoDocs) {
    const removedPayments = await deleteDocsWithPrefix(uid, storeId, "success_payment", "demo-sp-");
    const removedPending = await deleteDocsWithPrefix(uid, storeId, "PendingDineInOrder", "demo-pending-");
    const removedPickups = await deleteDocsWithPrefix(uid, storeId, "Table", `${storeId}-TakeOut-`);
    if (removedPayments || removedPending || removedPickups) {
      console.log(
        `    cleared demo-sp: ${removedPayments}, demo-pending: ${removedPending}, pickup tables: ${removedPickups}`
      );
    }
  }

  const batch = writeBatch(db);
  for (const tableName of tables) {
    const tableRef = doc(
      db,
      "stripe_customers",
      uid,
      "TitleLogoNameContent",
      storeId,
      "Table",
      `${storeId}-${tableName}`
    );
    batch.set(tableRef, { product: "[]", date: formatWebDate() }, { merge: true });
    const sentRef = doc(
      db,
      "stripe_customers",
      uid,
      "TitleLogoNameContent",
      storeId,
      "TableIsSent",
      `${storeId}-${tableName}-isSent`
    );
    batch.set(sentRef, { product: "[]", date: formatWebDate() }, { merge: true });
  }
  await batch.commit();

  const taxRate = parseFloat(definition.input.taxRate || "6");
  const liveTableNames = new Set();

  for (const live of definition.liveTables) {
    liveTableNames.add(live.tableName);
    const products = buildLiveTableProducts(definition, live, Date.now());
    const tableRef = doc(
      db,
      "stripe_customers",
      uid,
      "TitleLogoNameContent",
      storeId,
      "Table",
      `${storeId}-${live.tableName}`
    );
    const sentRef = doc(
      db,
      "stripe_customers",
      uid,
      "TitleLogoNameContent",
      storeId,
      "TableIsSent",
      `${storeId}-${live.tableName}-isSent`
    );
    const payload = { product: JSON.stringify(products), date: formatWebDate() };
    await setDoc(tableRef, payload, { merge: true });
    await setDoc(sentRef, payload, { merge: true });
    console.log(`    live table ${live.tableName}: ${products.length} items (+ kitchen snapshot)`);
  }

  for (const pickup of definition.livePickups ?? []) {
    const tableName = `TakeOut-${pickup.key}`;
    const products = buildCartLines(definition, pickup.lines, Date.now() + 9000);
    const tableRef = doc(
      db,
      "stripe_customers",
      uid,
      "TitleLogoNameContent",
      storeId,
      "Table",
      `${storeId}-${tableName}`
    );
    await setDoc(
      tableRef,
      {
        product: JSON.stringify(products),
        customerName: pickup.customerName ?? "",
        date: formatWebDate(),
      },
      { merge: true }
    );
    console.log(`    live pickup ${tableName}: ${products.length} items (${pickup.customerName ?? "guest"})`);
  }

  if (options.seedOrders) {
    for (const orderSeed of definition.orders) {
      const products = buildCartLines(definition, orderSeed.lines, Date.now() + Number(orderSeed.key));
      const { subtotal, tax, total } = summarizeOrder(products, taxRate);
      const orderDate = new Date();
      orderDate.setDate(orderDate.getDate() - (orderSeed.daysAgo ?? 0));
      orderDate.setHours(orderSeed.hour ?? 12, 30, 0, 0);

      const channel = orderSeed.channel;
      const docId = `demo-sp-${storeId}-${orderSeed.key}`;

      await setDoc(
        doc(db, "stripe_customers", uid, "TitleLogoNameContent", storeId, "success_payment", docId),
        {
          amount: Math.round(total * 100),
          amount_capturable: 0,
          amount_details: { tip: { amount: 0 } },
          amount_received: Math.round(total * 100),
          application: "",
          application_fee_amount: 0,
          automatic_payment_methods: null,
          canceled_at: null,
          cancellation_reason: null,
          capture_method: "automatic",
          client_secret: "pi_none",
          confirmation_method: "automatic",
          created: 0,
          currency: "usd",
          customer: null,
          dateTime: formatWebDate(orderDate),
          description: null,
          id: "pi_none",
          invoice: null,
          last_payment_error: null,
          latest_charge: channel === "POS Machine" ? "ch_demo_card" : "ch_none",
          livemode: true,
          metadata: {
            discount: 0,
            isDine: orderSeed.isTakeOut ? "TakeOut" : true,
            service_fee: orderSeed.serviceFee ?? 0,
            subtotal,
            tax,
            tips: channel === "Paid by Cash" ? roundMoney(total * 0.05) : 0,
            total,
          },
          next_action: null,
          object: "payment_intent",
          on_behalf_of: null,
          payment_method: "pm_none",
          payment_method_configuration_details: null,
          payment_method_options: {},
          card_present: {},
          request_extended_authorization: false,
          request_incremental_authorization_support: false,
          payment_method_types: paymentMethodTypes(channel),
          powerBy: channel === "Unpaid" ? "Unpaid" : channel,
          processing: null,
          receiptData: buildReceiptData(products),
          receipt_email: null,
          review: null,
          setup_future_usage: null,
          shipping: null,
          source: null,
          statement_descriptor: null,
          statement_descriptor_suffix: null,
          status: "succeeded",
          store: storeId,
          storeOwnerId: uid,
          stripe_store_acct: "",
          tableNum: orderSeed.tableName,
          ...(orderSeed.customerName ? { customerName: orderSeed.customerName } : {}),
          transfer_data: null,
          transfer_group: null,
          uid,
          user_email: email,
        },
        { merge: true }
      );
    }
    console.log(`    success_payment: ${definition.orders.length} orders`);
  }

  if (options.seedPending && definition.pendingOrders?.length) {
    for (const pending of definition.pendingOrders) {
      const products = buildCartLines(definition, pending.lines, Date.now() + Number(pending.key.replace(/\D/g, "") || 0));
      const { total } = summarizeOrder(products, taxRate);
      const createdAt = new Date(Date.now() - (pending.minutesAgo ?? 10) * 60 * 1000);
      const docId = `demo-pending-${storeId}-${pending.key}`;

      await setDoc(
        doc(db, "stripe_customers", uid, "TitleLogoNameContent", storeId, "PendingDineInOrder", docId),
        {
          table: pending.tableName,
          tableName: pending.tableName,
          items: buildPendingItems(products),
          total,
          amount: total,
          Status: pending.status,
          status: pending.status,
          username: pending.username,
          date: createdAt.toISOString(),
          isConfirm: false,
          store: storeId,
          storeOwnerId: uid,
        },
        { merge: true }
      );
    }
    console.log(`    PendingDineInOrder: ${definition.pendingOrders.length} notifications`);
  }

  return { storeId, skipped: false };
}

async function main() {
  console.log("Signing in…");
  const credential = await signInWithEmailAndPassword(auth, email, password);
  const uid = credential.user.uid;
  console.log(`Authenticated uid: ${uid}`);

  const storesSnap = await getDocs(
    collection(db, "stripe_customers", uid, "TitleLogoNameContent")
  );
  console.log("\nExisting stores:");
  for (const storeDoc of storesSnap.docs) {
    const data = storeDoc.data();
    console.log(`  - ${storeDoc.id}: ${data.storeNameCHI || data.Name || storeDoc.id}`);
  }

  console.log("\nSeeding demo stores (menus + images + seats + orders + notifications)…");
  for (const definition of DEMO_STORES) {
    await seedStore(uid, definition, {
      updateExisting: true,
      resetDemoDocs: true,
      seedOrders: true,
      seedPending: true,
    });
  }

  console.log("\nDone.");
  console.log("Per store: expanded menus (incl. 开台 items), live tables + pickups, 18+ paid orders, notifications.");
  console.log("Switch stores in Profile → check Menu / Seats / Revenue / Notifications.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
