import { db, isFirebaseReady } from '../firebase';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { Product, ClientCase, AccountingRecord } from '../types';

function getLocal<T>(key: string): T[] {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

function setLocal<T>(key: string, data: T[]) {
  localStorage.setItem(key, JSON.stringify(data));
}

export async function getProducts(): Promise<Product[]> {
  if (!isFirebaseReady || !db) return getLocal<Product>('barberia_products');
  const q = query(collection(db, 'products'), orderBy('name'));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Product));
}

export async function saveProduct(product: Product): Promise<void> {
  if (!isFirebaseReady || !db) {
    const products = getLocal<Product>('barberia_products');
    const idx = products.findIndex(p => p.id === product.id);
    if (idx >= 0) products[idx] = product;
    else products.push(product);
    setLocal('barberia_products', products);
    return;
  }
  if (product.id.startsWith('prod-')) {
    await addDoc(collection(db, 'products'), product);
  } else {
    await updateDoc(doc(db, 'products', product.id), { ...product });
  }
}

export async function deleteProduct(id: string): Promise<void> {
  if (!isFirebaseReady || !db) {
    setLocal('barberia_products', getLocal<Product>('barberia_products').filter(p => p.id !== id));
    return;
  }
  await deleteDoc(doc(db, 'products', id));
}

export async function getCases(): Promise<ClientCase[]> {
  if (!isFirebaseReady || !db) return getLocal<ClientCase>('barberia_cases');
  const q = query(collection(db, 'cases'), orderBy('date', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as ClientCase));
}

export async function saveCase(cc: ClientCase): Promise<void> {
  if (!isFirebaseReady || !db) {
    const cases = getLocal<ClientCase>('barberia_cases');
    const idx = cases.findIndex(c => c.id === cc.id);
    if (idx >= 0) cases[idx] = cc;
    else cases.push(cc);
    setLocal('barberia_cases', cases);
    return;
  }
  if (cc.id.startsWith('case-')) {
    await addDoc(collection(db, 'cases'), cc);
  } else {
    await updateDoc(doc(db, 'cases', cc.id), { ...cc });
  }
}

export async function deleteCase(id: string): Promise<void> {
  if (!isFirebaseReady || !db) {
    setLocal('barberia_cases', getLocal<ClientCase>('barberia_cases').filter(c => c.id !== id));
    return;
  }
  await deleteDoc(doc(db, 'cases', id));
}

export async function getAccounting(): Promise<AccountingRecord[]> {
  if (!isFirebaseReady || !db) return getLocal<AccountingRecord>('barberia_accounting');
  const q = query(collection(db, 'accounting'), orderBy('date', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as AccountingRecord));
}

export async function saveAccounting(record: AccountingRecord): Promise<void> {
  if (!isFirebaseReady || !db) {
    const records = getLocal<AccountingRecord>('barberia_accounting');
    const idx = records.findIndex(r => r.id === record.id);
    if (idx >= 0) records[idx] = record;
    else records.push(record);
    setLocal('barberia_accounting', records);
    return;
  }
  if (record.id.startsWith('acc-')) {
    await addDoc(collection(db, 'accounting'), record);
  } else {
    await updateDoc(doc(db, 'accounting', record.id), { ...record });
  }
}

export async function deleteAccounting(id: string): Promise<void> {
  if (!isFirebaseReady || !db) {
    setLocal('barberia_accounting', getLocal<AccountingRecord>('barberia_accounting').filter(r => r.id !== id));
    return;
  }
  await deleteDoc(doc(db, 'accounting', id));
}
