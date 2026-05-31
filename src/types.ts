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

// Server-side types (shared)
export interface User {
  id: string;
  nombre: string;
  email: string;
  celular: string;
  passwordHash: string;
  rol: string;
  estado: string;
  mustChangePassword?: boolean;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  lastLogin: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Website {
  id: string;
  titulo: string;
  descripcion: string;
  categoria: string;
  precio: number;
  imagenPrincipal: string;
  galeria: string[];
  demoUrl: string;
  archivoUrl: string;
  caracteristicas: string[];
  estado: string;
  creadoPor: string;
  fechaPublicacion: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientLead {
  id: string;
  nombre: string;
  telefono: string;
  email: string;
  tipoNegocio: string;
  presupuesto: number;
  mensaje: string;
  paginaInteresada: string;
  estado: string;
  fechaContacto: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactMessage {
  id: string;
  nombre: string;
  telefono: string;
  email: string;
  mensaje: string;
  respondido: boolean;
  fecha: string;
  createdAt: string;
}

export interface Promotion {
  id: string;
  titulo: string;
  descripcion: string;
  descuento: number;
  fechaInicio: string;
  fechaFin: string;
  activa: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChatbotLog {
  id: string;
  nombreCliente: string;
  telefono: string;
  tipoNegocio: string;
  necesidad: string;
  presupuesto: string;
  recomendacion: string;
  fecha: string;
  createdAt: string;
}

export interface DynamicConfig {
  nombreAgencia: string;
  whatsapp: string;
  correoContacto: string;
  facebookUrl: string;
  instagramUrl: string;
  linkedinUrl: string;
  logoUrl: string;
  coloresPrincipales: string[];
  textoHero: string;
  textoSlogan: string;
  chatbotWelcome: string;
}

export interface ClientRequest {
  id: string;
  nombre: string;
  email: string;
  celular: string;
  nombreNegocio: string;
  tipoNegocio: string;
  paginaInteresadaId: string;
  presupuesto: number;
  mensaje: string;
  estado: string;
  motivoRechazo: string | null;
  aprobadoPor: string | null;
  fechaSolicitud: string;
  fechaAprobacion: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  id: string;
  clienteId: string;
  websiteId: string;
  precio: number;
  estado: string;
  metodoContacto: string;
  observaciones: string;
  fechaOrden: string;
  fechaPago: string | null;
  fechaEntrega: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceItem {
  id: string;
  name: string;
  price: number;
  iconName?: string;
  description: string;
  duration: string;
  accent: string;
  popular: boolean;
}
