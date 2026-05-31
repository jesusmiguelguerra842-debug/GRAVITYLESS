import crypto from "crypto";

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

export interface AuditLog {
  id: string;
  usuario: string;
  accion: string;
  detalle: string;
  timestamp: string;
}

export interface AppDatabase {
  users: User[];
  websites: Website[];
  clients: ClientLead[];
  messages: ContactMessage[];
  promotions: Promotion[];
  chatbot_logs: ChatbotLog[];
  config: DynamicConfig;
  client_requests: ClientRequest[];
  orders: Order[];
  audit_logs: AuditLog[];
}

const DEFAULT_CONFIG: DynamicConfig = {
  nombreAgencia: "WebStudio AI",
  whatsapp: "521234567890",
  correoContacto: "contacto@webstudio.ai",
  facebookUrl: "https://facebook.com/webstudioai",
  instagramUrl: "https://instagram.com/webstudioai",
  linkedinUrl: "https://linkedin.com/company/webstudioai",
  logoUrl: "",
  coloresPrincipales: ["#38bdf8", "#0ea5e9", "#020617"],
  textoHero: "Creamos páginas web modernas, inteligentes y profesionales para negocios que quieren crecer.",
  textoSlogan: "WebStudio AI — Innovación Digital",
  chatbotWelcome: "¡Hola! Soy el asistente virtual de WebStudio AI. ¿En qué puedo ayudarte hoy?",
};

let db: AppDatabase | null = null;

function initDb(): AppDatabase {
  const defaultPasswordHash = hashPassword("Admin123!");

  return {
    users: [
      {
        id: "admin_master_001",
        nombre: "Administrador Master",
        email: "admin@webstudio.ai",
        celular: "521234567890",
        passwordHash: defaultPasswordHash,
        rol: "admin_master",
        estado: "activo",
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLogin: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
    websites: [
      {
        id: "site_bitecraft",
        titulo: "BiteCraft Fine Dining",
        descripcion: "Plantilla web moderna y elegante para restaurantes y negocios gastronómicos. Incluye menú interactivo, galería de platos, sistema de reservas y ubicación.",
        categoria: "Restaurantes",
        precio: 249,
        imagenPrincipal: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=800",
        galeria: [],
        demoUrl: "",
        archivoUrl: "",
        caracteristicas: ["Menú digital", "Galería de platos", "Reservas online", "Mapa interactivo"],
        estado: "disponible",
        creadoPor: "Sistema",
        fechaPublicacion: new Date().toISOString().split("T")[0],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "site_beardlounge",
        titulo: "The Classic Beard Lounge",
        descripcion: "Plantilla profesional para barberías y centros de estética. Diseño oscuro y elegante con galería de trabajos, precios y booking online.",
        categoria: "Barberías",
        precio: 199,
        imagenPrincipal: "https://images.unsplash.com/photo-1503951914875-452cb67b11c4?auto=format&fit=crop&q=80&w=800",
        galeria: [],
        demoUrl: "",
        archivoUrl: "",
        caracteristicas: ["Booking online", "Catálogo de servicios", "Galería de resultados", "WhatsApp integrado"],
        estado: "disponible",
        creadoPor: "Sistema",
        fechaPublicacion: new Date().toISOString().split("T")[0],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "site_urbanwear",
        titulo: "UrbanWear Street Style",
        descripcion: "Tienda online moderna para marcas de ropa urbana y accesorios. Incluye carrito de compras, catálogo de productos y pasarela de pago.",
        categoria: "E-commerce",
        precio: 399,
        imagenPrincipal: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=800",
        galeria: [],
        demoUrl: "",
        archivoUrl: "",
        caracteristicas: ["Carrito de compras", "Catálogo de productos", "Pasarela de pago", "Panel admin"],
        estado: "disponible",
        creadoPor: "Sistema",
        fechaPublicacion: new Date().toISOString().split("T")[0],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
    clients: [],
    messages: [],
    promotions: [],
    chatbot_logs: [],
    config: { ...DEFAULT_CONFIG },
    client_requests: [],
    orders: [],
    audit_logs: [],
  };
}

export function getDb(): AppDatabase {
  if (!db) {
    db = initDb();
  }
  return db;
}

export function updateDb(mutator: (database: AppDatabase) => void): void {
  const database = getDb();
  mutator(database);
}

export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

export function addAuditLog(usuario: string, accion: string, detalle: string): void {
  const database = getDb();
  database.audit_logs.unshift({
    id: `audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    usuario,
    accion,
    detalle,
    timestamp: new Date().toISOString(),
  });
}

export const AUTHORIZED_EMAILS = ["admin@webstudio.ai"];
