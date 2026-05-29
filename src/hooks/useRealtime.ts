import { useState, useEffect } from 'react';
import { getProducts, subscribeProducts, getAccounting, subscribeAccounting, getServices, subscribeServices, getResults, subscribeResults, type Listener } from '../services/db';

type Getter<T> = () => T;
type Subscriber = (cb: Listener) => () => void;

function useRealtime<T>(getter: Getter<T>, subscribe: Subscriber): T {
  const [data, setData] = useState<T>(() => getter());

  useEffect(() => {
    const unsub = subscribe(() => setData(getter()));
    return unsub;
  }, []);

  return data;
}

export function useProducts() {
  return useRealtime(getProducts, subscribeProducts);
}

export function useAccounting() {
  return useRealtime(getAccounting, subscribeAccounting);
}

export function useServices<T = any>() {
  return useRealtime(() => getServices<T>(), subscribeServices);
}

export function useResults() {
  return useRealtime(getResults, subscribeResults);
}
