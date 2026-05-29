import { db, isFirebaseReady } from '../firebase';
import { collection, getDocs, setDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { Product, ClientCase, AccountingRecord } from '../types';

const KEYS = {
  products: 'barberia_products',
  cases: 'barberia_cases',
  accounting: 'barberia_accounting',
} as const;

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

function getDeletedIds(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(`${key}_deleted`);
    return new Set<string>(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set<string>();
  }
}

function addDeletedId(key: string, id: string) {
  const s = getDeletedIds(key);
  s.add(id);
  localStorage.setItem(`${key}_deleted`, JSON.stringify([...s]));
}

function removeDeletedId(key: string, id: string) {
  const s = getDeletedIds(key);
  s.delete(id);
  localStorage.setItem(`${key}_deleted`, JSON.stringify([...s]));
}

async function firestoreRead<T extends { id: string }>(key: string, firebaseOp: () => Promise<T[]>): Promise<T[]> {
  if (!isFirebaseReady || !db) return getLocal<T>(key);
  try {
    const [local, firebase] = await Promise.all([
      Promise.resolve(getLocal<T>(key)),
      firebaseOp(),
    ]);
    const localIds = new Set(local.map(i => i.id));
    const deletedIds = getDeletedIds(key);
    const merged = [
      ...local,
      ...firebase.filter(fb => !localIds.has(fb.id) && !deletedIds.has(fb.id)),
    ];
    setLocal(key, merged);
    return merged;
  } catch {
    return getLocal<T>(key);
  }
}

async function firestoreWrite(firebaseOp: () => Promise<void>, localOp: () => void): Promise<void> {
  localOp();
  if (!isFirebaseReady || !db) return;
  try {
    await firebaseOp();
  } catch {
    // localStorage already updated, Firebase write failed — that's OK
  }
}

// ─── Products ───────────────────────────────────────────

export async function getProducts(): Promise<Product[]> {
  return firestoreRead(
    KEYS.products,
    async () => {
      const q = query(collection(db!, 'products'), orderBy('name'));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as Product));
    }
  );
}

export async function saveProduct(product: Product): Promise<void> {
  return firestoreWrite(
    async () => { await setDoc(doc(db!, 'products', product.id), product); },
    () => {
      const products = getLocal<Product>(KEYS.products);
      const idx = products.findIndex(p => p.id === product.id);
      if (idx >= 0) products[idx] = product;
      else products.push(product);
      setLocal(KEYS.products, products);
    }
  );
}

export async function deleteProduct(id: string): Promise<void> {
  return firestoreWrite(
    async () => { await deleteDoc(doc(db!, 'products', id)); },
    () => {
      setLocal(KEYS.products, getLocal<Product>(KEYS.products).filter(p => p.id !== id));
      addDeletedId(KEYS.products, id);
    }
  );
}

// ─── Cases ──────────────────────────────────────────────

export async function getCases(): Promise<ClientCase[]> {
  return firestoreRead(
    KEYS.cases,
    async () => {
      const q = query(collection(db!, 'cases'), orderBy('date', 'desc'));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as ClientCase));
    }
  );
}

export async function saveCase(cc: ClientCase): Promise<void> {
  return firestoreWrite(
    async () => { await setDoc(doc(db!, 'cases', cc.id), cc); },
    () => {
      const cases = getLocal<ClientCase>(KEYS.cases);
      const idx = cases.findIndex(c => c.id === cc.id);
      if (idx >= 0) cases[idx] = cc;
      else cases.push(cc);
      setLocal(KEYS.cases, cases);
      removeDeletedId(KEYS.cases, cc.id);
    }
  );
}

export async function deleteCase(id: string): Promise<void> {
  return firestoreWrite(
    async () => { await deleteDoc(doc(db!, 'cases', id)); },
    () => {
      setLocal(KEYS.cases, getLocal<ClientCase>(KEYS.cases).filter(c => c.id !== id));
      addDeletedId(KEYS.cases, id);
    }
  );
}

// ─── Accounting ─────────────────────────────────────────

export async function getAccounting(): Promise<AccountingRecord[]> {
  return firestoreRead(
    KEYS.accounting,
    async () => {
      const q = query(collection(db!, 'accounting'), orderBy('date', 'desc'));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as AccountingRecord));
    }
  );
}

export async function saveAccounting(record: AccountingRecord): Promise<void> {
  return firestoreWrite(
    async () => { await setDoc(doc(db!, 'accounting', record.id), record); },
    () => {
      const records = getLocal<AccountingRecord>(KEYS.accounting);
      const idx = records.findIndex(r => r.id === record.id);
      if (idx >= 0) records[idx] = record;
      else records.push(record);
      setLocal(KEYS.accounting, records);
      removeDeletedId(KEYS.accounting, record.id);
    }
  );
}

export async function deleteAccounting(id: string): Promise<void> {
  return firestoreWrite(
    async () => { await deleteDoc(doc(db!, 'accounting', id)); },
    () => {
      setLocal(KEYS.accounting, getLocal<AccountingRecord>(KEYS.accounting).filter(r => r.id !== id));
      addDeletedId(KEYS.accounting, id);
    }
  );
}
