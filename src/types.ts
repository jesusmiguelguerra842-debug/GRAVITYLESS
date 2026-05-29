export interface BookingSlot {
  id: string;
  time: string;
  status: 'available' | 'occupied' | 'pending';
  client: string;
  service: string;
  phone?: string;
  source?: 'whatsapp' | 'walk-in' | 'sistema' | 'web';
  date: string;
}

export interface MetricCard {
  title: string;
  value: string;
  change: string;
  trendingUp: boolean;
  type: 'balance' | 'appointments' | 'expenses';
}

export interface RevenueData {
  month: string;
  amount: number;
}

export interface ServiceDistribution {
  name: string;
  percentage: number;
  count: number;
  color: string;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  stock: number;
  description: string;
  image?: string;
}

export interface AccountingRecord {
  id: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  description: string;
  date: string;
  paymentMethod: string;
}

export interface ClientResult {
  id: string;
  clientName: string;
  service: string;
  description: string;
  image: string;
  imageBefore?: string;
  date: string;
  featured: boolean;
}
