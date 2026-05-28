import { db, isFirebaseReady } from '../firebase';
import { collection, getDocs, setDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { Product, ClientCase, AccountingRecord } from '../types';

function getLocal<T>(key: string): T[] {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

function setLocal<T>(key: string, data: T[]) {
  localStorage.setItem(key, JSON.stringify(data));
}

async function tryFirebase<T>(firebaseOp: () => Promise<T>, localOp: () => T): Promise<T> {
  if (!isFirebaseReady || !db) return localOp();
  try {
    return await firebaseOp();
  } catch {
    return localOp();
  }
}

export async function getProducts(): Promise<Product[]> {
  return tryFirebase(
    async () => {
      const q = query(collection(db!, 'products'), orderBy('name'));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as Product));
    },
    () => getLocal<Product>('barberia_products')
  );
}

export async function saveProduct(product: Product): Promise<void> {
  return tryFirebase(
    async () => { await setDoc(doc(db!, 'products', product.id), product); },
    () => {
      const products = getLocal<Product>('barberia_products');
      const idx = products.findIndex(p => p.id === product.id);
      if (idx >= 0) products[idx] = product;
      else products.push(product);
      setLocal('barberia_products', products);
    }
  );
}

export async function deleteProduct(id: string): Promise<void> {
  return tryFirebase(
    async () => { await deleteDoc(doc(db!, 'products', id)); },
    () => { setLocal('barberia_products', getLocal<Product>('barberia_products').filter(p => p.id !== id)); }
  );
}

export async function getCases(): Promise<ClientCase[]> {
  return tryFirebase(
    async () => {
      const q = query(collection(db!, 'cases'), orderBy('date', 'desc'));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as ClientCase));
    },
    () => getLocal<ClientCase>('barberia_cases')
  );
}

export async function saveCase(cc: ClientCase): Promise<void> {
  return tryFirebase(
    async () => { await setDoc(doc(db!, 'cases', cc.id), cc); },
    () => {
      const cases = getLocal<ClientCase>('barberia_cases');
      const idx = cases.findIndex(c => c.id === cc.id);
      if (idx >= 0) cases[idx] = cc;
      else cases.push(cc);
      setLocal('barberia_cases', cases);
    }
  );
}

export async function deleteCase(id: string): Promise<void> {
  return tryFirebase(
    async () => { await deleteDoc(doc(db!, 'cases', id)); },
    () => { setLocal('barberia_cases', getLocal<ClientCase>('barberia_cases').filter(c => c.id !== id)); }
  );
}

export async function getAccounting(): Promise<AccountingRecord[]> {
  return tryFirebase(
    async () => {
      const q = query(collection(db!, 'accounting'), orderBy('date', 'desc'));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as AccountingRecord));
    },
    () => getLocal<AccountingRecord>('barberia_accounting')
  );
}

export async function saveAccounting(record: AccountingRecord): Promise<void> {
  return tryFirebase(
    async () => { await setDoc(doc(db!, 'accounting', record.id), record); },
    () => {
      const records = getLocal<AccountingRecord>('barberia_accounting');
      const idx = records.findIndex(r => r.id === record.id);
      if (idx >= 0) records[idx] = record;
      else records.push(record);
      setLocal('barberia_accounting', records);
    }
  );
}

export async function deleteAccounting(id: string): Promise<void> {
  return tryFirebase(
    async () => { await deleteDoc(doc(db!, 'accounting', id)); },
    () => { setLocal('barberia_accounting', getLocal<AccountingRecord>('barberia_accounting').filter(r => r.id !== id)); }
  );
}
