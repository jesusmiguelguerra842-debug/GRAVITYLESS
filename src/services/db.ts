import { db, isFirebaseReady } from '../firebase';
import { setDoc, deleteDoc, doc, onSnapshot, collection } from 'firebase/firestore';
import { Product, AccountingRecord, ClientResult, BookingSlot } from '../types';

const KEYS = {
  products: 'barberia_products',
  accounting: 'barberia_accounting',
  services: 'barberia_services',
  results: 'barberia_results',
  slots: 'gentry_slots',
} as const;

// ─── Local cache helpers ────────────────────────────────

function getLocal<T>(key: string): T[] {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function setLocal<T>(key: string, data: T[]) {
  localStorage.setItem(key, JSON.stringify(data));
}

// ─── Subscription system ────────────────────────────────

export type Listener = () => void;
const subs: Record<string, Set<Listener>> = {};

function subscribe(key: string, cb: Listener) {
  if (!subs[key]) subs[key] = new Set();
  subs[key].add(cb);
  return () => subs[key]?.delete(cb);
}

function notify(key: string) {
  subs[key]?.forEach(cb => cb());
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.storageArea !== window.localStorage) return;
    if (!event.key) return;
    if (Object.values(KEYS).includes(event.key as any)) {
      notify(event.key);
    }
  });
}

// ─── Firestore real-time listeners (start once) ─────────

let started = false;
const unsubscribers: (() => void)[] = [];

function listenCollection<T extends { [key: string]: any }>(
  colName: string,
  localKey: string,
  getter: () => T[],
) {
  if (!db) return;

  let synced = false;

  const unsub = onSnapshot(collection(db, colName), (snapshot) => {
    const serverData = snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as unknown as T[];

    if (!synced) {
      synced = true;

      if (serverData.length > 0) {
        setLocal(localKey, serverData);
        notify(localKey);
      } else {
        const localData = getter();
        if (localData.length > 0) {
          localData.forEach(item => {
            setDoc(doc(db!, colName, item.id), item).catch(() => {});
          });
        }
      }
      return;
    }

    setLocal(localKey, serverData);
    notify(localKey);
  });

  unsubscribers.push(unsub);
}

export function startRealtimeSync() {
  if (started || !isFirebaseReady || !db) return;
  started = true;

  listenCollection('products', KEYS.products, getProducts);
  listenCollection('accounting', KEYS.accounting, getAccounting);
  listenCollection('services', KEYS.services, getServices);
  listenCollection('results', KEYS.results, getResults);
  listenCollection('slots', KEYS.slots, getSlots);
}

// ─── Public API ─────────────────────────────────────────

export function getProducts(): Product[] {
  return getLocal<Product>(KEYS.products);
}

export function subscribeProducts(cb: Listener) {
  return subscribe(KEYS.products, cb);
}

export async function saveProduct(product: Product): Promise<void> {
  if (isFirebaseReady && db) {
    try { await setDoc(doc(db, 'products', product.id), product); } catch {}
  }
  const products = getLocal<Product>(KEYS.products);
  const idx = products.findIndex(p => p.id === product.id);
  if (idx >= 0) products[idx] = product;
  else products.push(product);
  setLocal(KEYS.products, products);
  notify(KEYS.products);
}

export async function deleteProduct(id: string): Promise<void> {
  if (isFirebaseReady && db) {
    try { await deleteDoc(doc(db, 'products', id)); } catch {}
  }
  setLocal(KEYS.products, getLocal<Product>(KEYS.products).filter(p => p.id !== id));
  notify(KEYS.products);
}

// ─── Accounting ─────────────────────────────────────────

export function getAccounting(): AccountingRecord[] {
  return getLocal<AccountingRecord>(KEYS.accounting);
}

export function subscribeAccounting(cb: Listener) {
  return subscribe(KEYS.accounting, cb);
}

export async function saveAccounting(record: AccountingRecord): Promise<void> {
  if (isFirebaseReady && db) {
    try { await setDoc(doc(db, 'accounting', record.id), record); } catch {}
  }
  const records = getLocal<AccountingRecord>(KEYS.accounting);
  const idx = records.findIndex(r => r.id === record.id);
  if (idx >= 0) records[idx] = record;
  else records.push(record);
  setLocal(KEYS.accounting, records);
  notify(KEYS.accounting);
}

export async function deleteAccounting(id: string): Promise<void> {
  if (isFirebaseReady && db) {
    try { await deleteDoc(doc(db, 'accounting', id)); } catch {}
  }
  setLocal(KEYS.accounting, getLocal<AccountingRecord>(KEYS.accounting).filter(r => r.id !== id));
  notify(KEYS.accounting);
}

// ─── Services ────────────────────────────────────────────

export function getServices<T = any>(): T[] {
  return getLocal<T>(KEYS.services);
}

export function subscribeServices(cb: Listener) {
  return subscribe(KEYS.services, cb);
}

export async function saveService(service: any): Promise<void> {
  if (isFirebaseReady && db) {
    try { await setDoc(doc(db, 'services', service.id), service); } catch {}
  }
  const services = getLocal(KEYS.services);
  const idx = services.findIndex((s: any) => s.id === service.id);
  if (idx >= 0) services[idx] = service;
  else services.push(service);
  setLocal(KEYS.services, services);
  notify(KEYS.services);
}

export async function deleteService(id: string): Promise<void> {
  if (isFirebaseReady && db) {
    try { await deleteDoc(doc(db, 'services', id)); } catch {}
  }
  setLocal(KEYS.services, getLocal(KEYS.services).filter((s: any) => s.id !== id));
  notify(KEYS.services);
}

// ─── Slots (Booking) ─────────────────────────────────────

export function getSlots(): BookingSlot[] {
  return getLocal<BookingSlot>(KEYS.slots);
}

export function subscribeSlots(cb: Listener) {
  return subscribe(KEYS.slots, cb);
}

export async function saveSlots(slots: BookingSlot[]): Promise<void> {
  if (isFirebaseReady && db) {
    try {
      await Promise.all(slots.map(s => setDoc(doc(db, 'slots', s.id), s)));
    } catch {}
  }
  setLocal(KEYS.slots, slots);
  notify(KEYS.slots);
}

export async function saveSlot(slot: BookingSlot): Promise<void> {
  if (isFirebaseReady && db) {
    try { await setDoc(doc(db, 'slots', slot.id), slot); } catch {}
  }
  const slots = getSlots();
  const idx = slots.findIndex(s => s.id === slot.id);
  if (idx >= 0) slots[idx] = slot;
  else slots.push(slot);
  setLocal(KEYS.slots, slots);
  notify(KEYS.slots);
}

export async function deleteSlot(id: string): Promise<void> {
  if (isFirebaseReady && db) {
    try { await deleteDoc(doc(db, 'slots', id)); } catch {}
  }
  setLocal(KEYS.slots, getSlots().filter(s => s.id !== id));
  notify(KEYS.slots);
}

// ─── Client Results ──────────────────────────────────────

export function getResults(): ClientResult[] {
  return getLocal<ClientResult>(KEYS.results);
}

export function subscribeResults(cb: Listener) {
  return subscribe(KEYS.results, cb);
}

export function saveResult(result: ClientResult) {
  if (isFirebaseReady && db) {
    try { setDoc(doc(db, 'results', result.id), result); } catch {}
  }
  const results = getResults();
  const idx = results.findIndex(r => r.id === result.id);
  if (idx >= 0) results[idx] = result;
  else results.push(result);
  setLocal(KEYS.results, results);
  notify(KEYS.results);
}

export function deleteResult(id: string) {
  if (isFirebaseReady && db) {
    try { deleteDoc(doc(db, 'results', id)); } catch {}
  }
  setLocal(KEYS.results, getResults().filter(r => r.id !== id));
  notify(KEYS.results);
}

// ─── Reset ──────────────────────────────────────────────

const COLLECTIONS = ['products', 'accounting', 'services', 'results', 'slots'] as const;

export async function resetAllData() {
  if (isFirebaseReady && db) {
    const promises: Promise<void>[] = [];

    for (const colName of COLLECTIONS) {
      const docs = getLocal<{ id: string }>(KEYS[colName]);
      for (const d of docs) {
        promises.push(deleteDoc(doc(db, colName, d.id)).catch(() => {}));
      }
    }

    // Reset barber status in Firestore
    promises.push(setDoc(doc(db, 'config', 'barberStatus'), { status: 'disponible' }).catch(() => {}));

    await Promise.all(promises);
  }

  const allKeys = [KEYS.products, KEYS.accounting, KEYS.services, KEYS.results, KEYS.slots];
  allKeys.forEach(k => localStorage.removeItem(k));
  allKeys.forEach(k => localStorage.removeItem(`${k}_deleted`));
  localStorage.removeItem('barberia_status');
  localStorage.removeItem('barberia_walkin_start');
  localStorage.removeItem('barberia_appointments');
  localStorage.removeItem('barberia_data_version');
  localStorage.removeItem('selected_service');
}
