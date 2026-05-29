import { db, isFirebaseReady } from '../firebase';
import { collection, getDocs, setDoc, deleteDoc, doc } from 'firebase/firestore';
import { Product, ClientCase, AccountingRecord } from '../types';

const KEYS = {
  products: 'barberia_products',
  cases: 'barberia_cases',
  accounting: 'barberia_accounting',
} as const;

// ─── Local helpers ──────────────────────────────────────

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

// ─── Public API — always reads/writes localStorage ──────

export async function getProducts(): Promise<Product[]> {
  return getLocal<Product>(KEYS.products);
}

export async function saveProduct(product: Product): Promise<void> {
  const products = getLocal<Product>(KEYS.products);
  const idx = products.findIndex(p => p.id === product.id);
  if (idx >= 0) products[idx] = product;
  else products.push(product);
  setLocal(KEYS.products, products);
  syncToFirebase('products', product.id, product);
}

export async function deleteProduct(id: string): Promise<void> {
  setLocal(KEYS.products, getLocal<Product>(KEYS.products).filter(p => p.id !== id));
  deleteFromFirebase('products', id);
}

// ─── Cases ──────────────────────────────────────────────

export async function getCases(): Promise<ClientCase[]> {
  return getLocal<ClientCase>(KEYS.cases);
}

export async function saveCase(cc: ClientCase): Promise<void> {
  const cases = getLocal<ClientCase>(KEYS.cases);
  const idx = cases.findIndex(c => c.id === cc.id);
  if (idx >= 0) cases[idx] = cc;
  else cases.push(cc);
  setLocal(KEYS.cases, cases);
  syncToFirebase('cases', cc.id, cc);
}

export async function deleteCase(id: string): Promise<void> {
  setLocal(KEYS.cases, getLocal<ClientCase>(KEYS.cases).filter(c => c.id !== id));
  deleteFromFirebase('cases', id);
}

// ─── Accounting ─────────────────────────────────────────

export async function getAccounting(): Promise<AccountingRecord[]> {
  return getLocal<AccountingRecord>(KEYS.accounting);
}

export async function saveAccounting(record: AccountingRecord): Promise<void> {
  const records = getLocal<AccountingRecord>(KEYS.accounting);
  const idx = records.findIndex(r => r.id === record.id);
  if (idx >= 0) records[idx] = record;
  else records.push(record);
  setLocal(KEYS.accounting, records);
  syncToFirebase('accounting', record.id, record);
}

export async function deleteAccounting(id: string): Promise<void> {
  setLocal(KEYS.accounting, getLocal<AccountingRecord>(KEYS.accounting).filter(r => r.id !== id));
  deleteFromFirebase('accounting', id);
}

// ─── Firebase background sync (best-effort) ─────────────

function syncToFirebase(collectionName: string, id: string, data: unknown) {
  if (!isFirebaseReady || !db) return;
  setDoc(doc(db, collectionName, id), data).catch(() => {});
}

function deleteFromFirebase(collectionName: string, id: string) {
  if (!isFirebaseReady || !db) return;
  deleteDoc(doc(db, collectionName, id)).catch(() => {});
}
