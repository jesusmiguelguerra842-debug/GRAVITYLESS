/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express, { Request, Response, NextFunction } from "express";
import path from "path";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { 
  getDb, updateDb, addAuditLog, hashPassword, AUTHORIZED_EMAILS 
} from "./server/dbStore";
import { 
  User, Website, ClientLead, ContactMessage, Promotion, ChatbotLog, DynamicConfig,
  ClientRequest, Order
} from "./src/types";

// Active admin sessions tokens map
// String token -> { userId: string, lastUsed: number }
interface SessionDef {
  userId: string;
  nombre: string;
  email: string;
  rol: string;
  mustChangePassword?: boolean;
  lastUsed: number;
}
const ACTIVE_SESSIONS: Record<string, SessionDef> = {};

// Clean inactive sessions after 4 hours
setInterval(() => {
  const now = Date.now();
  const maxIdleTime = 4 * 60 * 60 * 1000; // 4 hours
  for (const token in ACTIVE_SESSIONS) {
    if (now - ACTIVE_SESSIONS[token].lastUsed > maxIdleTime) {
      delete ACTIVE_SESSIONS[token];
    }
  }
}, 15 * 60 * 1000); // clear every 15 minutes

// Initialize Gemini Client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (key && key !== "MY_GEMINI_API_KEY" && key.trim() !== "") {
      try {
        aiClient = new GoogleGenAI({
          apiKey: key,
          httpOptions: {
            headers: {
              "User-Agent": "aistudio-build",
            },
          },
        });
      } catch (err) {
        console.warn("Could not instantiate GoogleGenAI client:", err);
      }
    }
  }
  return aiClient;
}

// Authentication Middleware to protect Admin Routes
function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "No autorizado. Sesión no iniciada." });
  }

  const token = authHeader.substring(7);
  const session = ACTIVE_SESSIONS[token];
  if (!session) {
    return res.status(401).json({ error: "Sesión inválida o expirada. Por favor, ingresa tus credenciales nuevamente." });
  }

  // Check lockout status of the corresponding user
  const db = getDb();
  const user = db.users.find(u => u.id === session.userId);
  if (!user) {
    delete ACTIVE_SESSIONS[token];
    return res.status(401).json({ error: "Usuario no encontrado." });
  }

  if (user.lockedUntil) {
    const now = new Date();
    const lockTime = new Date(user.lockedUntil);
    if (lockTime > now) {
      delete ACTIVE_SESSIONS[token];
      return res.status(403).json({ error: "Esta cuenta está bloqueada temporalmente por seguridad." });
    }
  }

  // Enforce administrator role explicitly
  const role = (user.rol || "").toLowerCase();
  if (role !== "admin" && role !== "admin master" && role !== "admin_master") {
    return res.status(403).json({ error: "No autorizado. Acceso exclusivo para administradores." });
  }

  if (user.estado !== "activo") {
    return res.status(403).json({ error: "Cuenta inactiva o bloqueada." });
  }

  // Update session freshness
  session.lastUsed = Date.now();
  // Attach user context
  (req as any).user = session;
  next();
}

// Authentication Middleware to protect Client Dashboard Routes
function requireClient(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "No autorizado. Sesión no iniciada." });
  }

  const token = authHeader.substring(7);
  const session = ACTIVE_SESSIONS[token];
  if (!session) {
    return res.status(401).json({ error: "Sesión inválida o expirada." });
  }

  const db = getDb();
  const user = db.users.find(u => u.id === session.userId);
  if (!user) {
    delete ACTIVE_SESSIONS[token];
    return res.status(401).json({ error: "Usuario no encontrado." });
  }

  if (user.lockedUntil) {
    const now = new Date();
    const lockTime = new Date(user.lockedUntil);
    if (lockTime > now) {
      delete ACTIVE_SESSIONS[token];
      return res.status(403).json({ error: "Esta cuenta está bloqueada temporalmente por seguridad." });
    }
  }

  // Validate client role and status
  const role = (user.rol || "").toLowerCase();
  if (role !== "cliente") {
    return res.status(403).json({ error: "Acceso denegado. Se requiere cuenta de cliente autorizada." });
  }

  if (user.estado !== "activo") {
    return res.status(403).json({ error: "Cuenta de cliente inactiva o desaprobada." });
  }

  // Update session freshness
  session.lastUsed = Date.now();
  (req as any).user = session;
  next();
}

// Helper to sanitise string inputs
function sanitizeString(str: any): string {
  if (typeof str !== "string") return "";
  return str.replace(/<[^>]*>/g, "").trim(); // simple strip tags to avoid simple XSS
}

// Validation helpers
function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone: string): boolean {
  // Only numbers and minimum of 10 digits as requested
  const numericOnly = phone.replace(/\D/g, "");
  return numericOnly.length >= 10 && /^\d+$/.test(numericOnly);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // 1. --- CLIENT API: Configuration & Metadata ---
  app.get("/api/config", (req, res) => {
    const db = getDb();
    res.json(db.config);
  });

  // 2. --- CLIENT API: Websites Catalog ---
  app.get("/api/websites", (req, res) => {
    const db = getDb();
    // Return all websites (filters can be done either frontend or backend)
    res.json(db.websites);
  });

  app.get("/api/websites/:id", (req, res) => {
    const db = getDb();
    const site = db.websites.find(w => w.id === req.params.id);
    if (!site) return res.status(404).json({ error: "Sitio web no encontrado." });
    res.json(site);
  });

  // 3. --- CLIENT API: Active Promotions ---
  app.get("/api/promotions", (req, res) => {
    const db = getDb();
    const activePromos = db.promotions.filter(p => p.activa);
    res.json(activePromos);
  });

  // 4. --- CLIENT API: Client Contact Leads Submission (With detailed validation) ---
  app.post("/api/clients", (req, res) => {
    try {
      const { nombre, telefono, email, tipoNegocio, presupuesto, mensaje, paginaInteresada } = req.body;

      const cleanNombre = sanitizeString(nombre);
      const cleanTelefono = sanitizeString(telefono).replace(/\D/g, ""); // strip non-digits as required
      const cleanEmail = sanitizeString(email);
      const cleanTipoNegocio = sanitizeString(tipoNegocio);
      const numPresupuesto = Number(presupuesto) || 0;
      const cleanMensaje = sanitizeString(mensaje);
      const cleanPaginaInteresada = sanitizeString(paginaInteresada);

      // FORM VALIDATIONS:
      // Name cannot be empty
      if (!cleanNombre) {
        return res.status(400).json({ error: "El nombre completo es requerido y no puede estar vacío." });
      }

      // Telephone only accepts numbers and must be minimum 10 digits
      if (!cleanTelefono) {
        return res.status(400).json({ error: "El teléfono es requerido." });
      }
      if (cleanTelefono.length < 10) {
        return res.status(400).json({ error: "El teléfono debe contener un mínimo de 10 dígitos numéricos." });
      }

      // Email must be a valid format
      if (!cleanEmail || !isValidEmail(cleanEmail)) {
        return res.status(400).json({ error: "El correo electrónico provisto no tiene un formato válido." });
      }

      // Message must be minimum 10 characters
      if (!cleanMensaje || cleanMensaje.length < 10) {
        return res.status(400).json({ error: "El mensaje adicional debe poseer al menos 10 caracteres explicativos." });
      }

      let newLead: ClientLead | null = null;

      updateDb((db) => {
        newLead = {
          id: `lead_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          nombre: cleanNombre,
          telefono: cleanTelefono,
          email: cleanEmail,
          tipoNegocio: cleanTipoNegocio || "No especificado",
          presupuesto: numPresupuesto,
          mensaje: cleanMensaje,
          paginaInteresada: cleanPaginaInteresada || "Diseño Personalizado",
          estado: "Nuevo",
          fechaContacto: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        db.clients.unshift(newLead);
      });

      addAuditLog("sistema", "NUEVO_CLIENTE_INSCRITO", `Inscripción del cliente lead ${cleanNombre} (${cleanEmail}) interesando en '${newLead!.paginaInteresada}'.`);

      res.status(201).json({ success: true, lead: newLead, message: "¡Tu solicitud ha sido enviada exitosamente! Nos contactaremos a la brevedad." });
    } catch (err: any) {
      res.status(500).json({ error: "Ocurrió un error procesando el formulario en el servidor." });
    }
  });

  // 5. --- CLIENT API: General Contact Message (With detailed validation) ---
  app.post("/api/messages", (req, res) => {
    try {
      const { nombre, telefono, email, mensaje } = req.body;

      const cleanNombre = sanitizeString(nombre);
      const cleanTelefono = sanitizeString(telefono).replace(/\D/g, "");
      const cleanEmail = sanitizeString(email);
      const cleanMensaje = sanitizeString(mensaje);

      // Same strict validation checks:
      if (!cleanNombre) {
        return res.status(400).json({ error: "El nombre completo es requerido y no puede estar vacío." });
      }
      if (!cleanTelefono || cleanTelefono.length < 10) {
        return res.status(400).json({ error: "El teléfono es requerido y debe poseer al menos 10 dígitos numéricos." });
      }
      if (!cleanEmail || !isValidEmail(cleanEmail)) {
        return res.status(400).json({ error: "El correo electrónico provisto no tiene un formato válido." });
      }
      if (!cleanMensaje || cleanMensaje.length < 10) {
        return res.status(400).json({ error: "El mensaje de contacto debe poseer al menos 10 caracteres." });
      }

      let newMsg: ContactMessage | null = null;
      updateDb((db) => {
        newMsg = {
          id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          nombre: cleanNombre,
          telefono: cleanTelefono,
          email: cleanEmail,
          mensaje: cleanMensaje,
          respondido: false,
          fecha: new Date().toISOString(),
          createdAt: new Date().toISOString()
        };
        db.messages.unshift(newMsg);
      });

      addAuditLog("sistema", "CONTACTO_RECIBIDO", `Nuevo mensaje de contacto recibido de ${cleanNombre} (${cleanEmail}).`);

      res.status(201).json({ success: true, message: "Mensaje enviado con éxito. Te responderemos muy pronto." });
    } catch (err) {
      res.status(500).json({ error: "Ocurrió un error enviando tu mensaje." });
    }
  });

  // 6. --- CLIENT API: AI Smart Chatbot Assistant ---
  app.post("/api/chatbot/message", async (req, res) => {
    const { message, history, questionnaireAnswers } = req.body;
    const userMsg = sanitizeString(message);

    if (!userMsg) {
      return res.status(400).json({ error: "El mensaje de usuario está vacío." });
    }

    const ai = getGeminiClient();
    if (ai) {
      try {
        // Formulate a clean structured prompt to instruct Gemini on how to handle the customer choice guide
        const systemPrompt = `Eres el Asistente Virtual Inteligente de "WebStudio AI", una agencia digital premium que vende sitios web modernos y profesionales.
Slogan de la agencia: "Creamos páginas web modernas, inteligentes y profesionales para negocios que quieren crecer."

Tu único objetivo es guiar al cliente de manera amable, amigable y muy profesional para definir qué tipo de página web necesita, haciéndole una por una las siguientes preguntas si aún no las ha respondido:
1. ¿Qué tipo de negocio tienes?
2. ¿Quieres una página informativa, un catálogo o una tienda online?
3. ¿Necesitas recibir pedidos o pagos?
4. ¿Tienes logo para tu negocio?
5. ¿Tienes definidos colores de marca oficiales?
6. ¿Cuál es tu presupuesto aproximado?
7. ¿Necesitas un botón directo de WhatsApp para tus clientes?
8. ¿Quieres una página básica (presencia digital rápida), profesional (secciones, portafolio y contacto) o premium (avanzada, con chatbot y automatizaciones)?

Respuestas recopiladas hasta ahora: ${JSON.stringify(questionnaireAnswers || {})}

Instrucciones de comportamiento:
- Mantén un tono sumamente tecnológico, elegante, claro y persuasivo.
- Pregunta una pregunta a la vez, de manera natural, o resume amablemente lo pendiente.
- Si el usuario ya proporcionó todas o la mayoría de las respuestas, realiza una recomendación de excelente calidad.
- Si recomiendas un paquete, nómbralo específicamente: "Paquete Básico", "Paquete Profesional" o "Paquete Premium". Explica por qué ese paquete se acopla a las necesidades del usuario.
- En caso de corresponder, menciona que contamos con plantillas listas en nuestro catálogo como "BiteCraft Fine Dining" para restaurantes, "The Classic Beard Lounge" para barberías, o "UrbanWear" para tiendas.
- Ofrece siempre un resumen final donde recomiendas el plan ideal de forma estructurada con viñetas elegantes.
- No uses nombres técnicos internos ni inventes planes adicionales.

Historial de conversación reciente:
${(history || []).map((h: any) => `${h.role === 'user' ? 'Cliente' : 'Chatbot'}: ${h.text}`).join('\n')}
Cliente actual: ${userMsg}

Por favor, genera la respuesta del Chatbot en español utilizando markdown elegante.`;

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: userMsg,
          config: {
            systemInstruction: systemPrompt,
            temperature: 0.7,
          }
        });

        const reply = response.text || "Disculpa, estoy analizando la mejor opción para ti. ¿Podrías indicarme qué tipo de negocio tienes?";
        return res.json({ reply });

      } catch (err: any) {
        console.error("Gemini chatbot error, running fallback router:", err);
        // Fallback to local expert rules engine directly below
      }
    }

    // --- RULES-BASED EXPERT CHATBOT ENGINE (Resilient, Offline-Ready & Premium) ---
    // If Gemini key is not set, or failed, we execute this high-quality Spanish decision system
    let reply = "";
    const lower = userMsg.toLowerCase();
    const answers = questionnaireAnswers || {};

    // Detect answers dynamically inside lower text for the offline experience
    if (lower.includes("restaurante") || lower.includes("comida") || lower.includes("cafeteria")) {
      answers.negocio = "Restaurante";
    } else if (lower.includes("barber") || lower.includes("peluquer") || lower.includes("salon")) {
      answers.negocio = "Barbería / Estética";
    } else if (lower.includes("tienda") || lower.includes("ropa") || lower.includes("vender") || lower.includes("ropa")) {
      answers.negocio = "Tienda Online / E-commerce";
    }

    if (lower.includes("informativ") || lower.includes("sencill")) {
      answers.tipo = "Informativa";
    } else if (lower.includes("catalog")) {
      answers.tipo = "Catálogo";
    } else if (lower.includes("tienda") || lower.includes("compras")) {
      answers.tipo = "Tienda Virtual";
    }

    if (lower.includes("básico") || lower.includes("economico") || lower.includes("basico")) {
      answers.nivel = "Básico";
    } else if (lower.includes("profesional") || lower.includes("medio")) {
      answers.nivel = "Profesional";
    } else if (lower.includes("premium") || lower.includes("avanzad")) {
      answers.nivel = "Premium";
    }

    // Interactive step selection based on what answers we have
    if (!answers.negocio) {
      reply = "¡Excelente elección! Me entusiasma guiarte hacia tu web ideal. Cuéntame, **¿De qué tipo es tu negocio, marca o emprendimiento?** (Por ejemplo: restaurante, tienda de ropa, barbería, consultorio profesional, etc).";
    } else if (!answers.tipo) {
      reply = `¡Qué gran iniciativa de negocio! Un proyecto de tipo **${answers.negocio}** tiene un enorme potencial en el ámbito digital.\n\nPara avanzar, **¿qué tipo de formato prefieres que tenga tu página web?**:\n1. **Informativa** (Para dar a conocer servicios y contacto básico).\n2. **Catálogo interactivo** (Exhibir productos con imágenes y descripciones).\n3. **Tienda online completa** (Para recibir compras directas o pedidos).`;
    } else if (answers.carrito === undefined) {
      reply = "Perfecto. Para estructurar tu presupuesto de manera profesional, **¿necesitas que tus clientes realicen compras, manejen un carrito de compras y realicen pedidos directamente por WhatsApp o tarjeta?**";
      answers.carrito = lower.includes("si") || lower.includes("sí") || lower.includes("pedidos") || lower.includes("carrito");
    } else if (answers.logo === undefined) {
      reply = "¿Cuentas ya con un **logo oficial** y los **colores de marca** predefinidos para tu presencia digital?";
      answers.logo = lower.includes("si") || lower.includes("sí") || lower.includes("tengo");
    } else if (!answers.presupuesto) {
      reply = "Entendido. Mantener consistencia visual es clave. **¿Cuál es tu presupuesto estimado para este proyecto?** O ¿prefieres un paquete ajustado y económico?";
      answers.presupuesto = userMsg;
    } else {
      // Formulate complete tailored recommendation
      let plan = "Profesional";
      let explicacion = "";

      if (answers.tipo.includes("Tienda") || lower.includes("tienda") || lower.includes("premium")) {
        plan = "Premium";
        explicacion = "Dado que buscas una solución robusta con pasarelas de pago, administración avanzada, chatbot integrado y catálogo e-commerce interactivo.";
      } else if (answers.tipo.includes("Informativa") && (lower.includes("básico") || lower.includes("barato") || lower.includes("sencillo"))) {
        plan = "Básico";
        explicacion = "Ya que requieres presencia digital ultra rápida, ligera, con diseño adaptable, botón directo a WhatsApp y secciones informativas de alta conversión.";
      } else {
        plan = "Profesional";
        explicacion = "Porque encaja idóneamente para exhibir tu catálogo, recibir leads segmentados, disponer de galería autogestionable y contar con botón de contacto integrado.";
      }

      reply = `### 🎉 ¡Tengo la recomendación perfecta para ti!

Basado en nuestro diálogo, el plan ideal para impulsar tu negocio de **${answers.negocio}** es el **Paquete ${plan}**.

**¿Por qué este paquete?**
${explicacion}

**Características destacadas incluidas:**
${plan === "Básico" ? `
- Página exclusiva de aterrizaje con diseño responsive.
- Botón directo de contacto a WhatsApp para concretar ventas rápidas.
- Formulario básico de recolección de leads.` : plan === "Profesional" ? `
- Estructura de secciones múltiples (Inicio, Nosotros, Servicios/Catálogo, Formulario).
- Galeria interactiva para exhibición de productos/trabajos.
- Formularios inteligentes de cotización directa.` : `
- Plataforma avanzada con carrito de compras integrado.
- Asistente de inteligencia artificial incorporado en la página para tus propios clientes.
- Panel administrativo autogestionable avanzado.`
}

**Presupuesto aproximado:** $${plan === "Básico" ? "149 USD" : plan === "Profesional" ? "249 USD" : "399 USD"}

*¿Qué te parece esta propuesta? Si te interesa, puedes presionar el botón de **'Me Interesa este Proyecto'** abajo para agendar con un asesor especialista por WhatsApp o dejarnos tus datos de inmediato.*`;
    }

    res.json({ reply, updatedAnswers: answers });
  });

  // chatbot logs collection submission from chat interface
  app.post("/api/chatbot/save-lead", (req, res) => {
    const { nombreCliente, telefono, tipoNegocio, necesidad, presupuesto, recomendacion } = req.body;

    const cleanNombre = sanitizeString(nombreCliente);
    const cleanTelefono = sanitizeString(telefono).replace(/\D/g, "");
    const cleanTipo = sanitizeString(tipoNegocio);
    const cleanNecesidad = sanitizeString(necesidad);
    const cleanPresupuesto = sanitizeString(presupuesto);
    const cleanRecomendacion = sanitizeString(recomendacion);

    if (!cleanNombre || cleanTelefono.length < 10) {
      return res.status(400).json({ error: "Nombre completo y un teléfono válido (mínimo 10 dígitos) son obligatorios." });
    }

    let newChatLog: ChatbotLog | null = null;
    updateDb((db) => {
      newChatLog = {
        id: `chatlog_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        nombreCliente: cleanNombre,
        telefono: cleanTelefono,
        tipoNegocio: cleanTipo || "No especificado",
        necesidad: cleanNecesidad || "Automatizada por chatbot",
        presupuesto: cleanPresupuesto || "A coordinar",
        recomendacion: cleanRecomendacion,
        fecha: new Date().toISOString(),
        createdAt: new Date().toISOString()
      };
      db.chatbot_logs.unshift(newChatLog);

      // Automatically register a new client interest record connected to the database
      const newLead: ClientLead = {
        id: `lead_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        nombre: cleanNombre,
        telefono: cleanTelefono,
        email: "chatbot_lead@webstudio.ai", // placeholder to complete manually
        tipoNegocio: cleanTipo || "Definido por Chatbot",
        presupuesto: cleanPresupuesto.includes("Básico") ? 149 : cleanPresupuesto.includes("Profesional") ? 249 : 399,
        mensaje: `Contacto registrado mediante Chatbot interactivo. Recomendación sugerida: ${cleanRecomendacion}. Requerimiento: ${cleanNecesidad}.`,
        paginaInteresada: `Paquete ${cleanRecomendacion}`,
        estado: "Nuevo",
        fechaContacto: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      db.clients.unshift(newLead);
    });

    addAuditLog("sistema", "CHATBOT_LEAD_REGISTRADO", `Lead registrado vía Chatbot: ${cleanNombre} deseando ${cleanRecomendacion}.`);

    res.status(201).json({ success: true, log: newChatLog, message: "¡Lead de Chatbot guardado exitosamente en base de datos!" });
  });

  // 7. --- ADMIN API: PRIVATE SECURE LOGIN (With anti-brute force, lockout & secure hash) ---
  app.post("/api/auth/login", (req, res) => {
    try {
      const { email, password } = req.body;

      const cleanEmail = sanitizeString(email).trim().toLowerCase();
      const cleanPassword = typeof password === "string" ? password : "";

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!cleanEmail || !cleanPassword || !emailRegex.test(cleanEmail)) {
        return res.status(401).json({ error: "Correo o contraseña incorrectos." });
      }

      const db = getDb();
      const adminUserIndex = db.users.findIndex(u => u.email === cleanEmail);

      if (adminUserIndex === -1) {
        addAuditLog("anonimo", "INTENTO_FALLIDO", `Intento de acceso fallido con correo inexistente: ${cleanEmail}`);
        return res.status(401).json({ error: "Correo o contraseña incorrectos." });
      }

      const adminUser = db.users[adminUserIndex];

      // Check Lockout Timer (30 minutes lockout after 5 failures)
      if (adminUser.lockedUntil) {
        const lockExpiration = new Date(adminUser.lockedUntil);
        const now = new Date();
        if (lockExpiration > now) {
          return res.status(403).json({ 
            error: "Demasiados intentos fallidos. Intenta nuevamente en 30 minutos." 
          });
        } else {
          // Lock has expired, reset counter
          updateDb((database) => {
            database.users[adminUserIndex].lockedUntil = null;
            database.users[adminUserIndex].failedLoginAttempts = 0;
            database.users[adminUserIndex].updatedAt = new Date().toISOString();
          });
          adminUser.failedLoginAttempts = 0;
          adminUser.lockedUntil = null;
        }
      }

      // Role check: must be active administrator (e.g. "Admin Master", "Admin", "admin_master", "admin") or approved client ("cliente")
      const userRole = (adminUser.rol || "").toLowerCase();
      const isAuthorizedRole = userRole === "admin" || userRole === "admin master" || userRole === "admin_master" || userRole === "cliente";

      if (!isAuthorizedRole) {
        addAuditLog(adminUser.id, "INTENTO_SIN_ROL", `Intento de acceso sin rol válido para: ${cleanEmail}`);
        return res.status(401).json({ error: "Correo o contraseña incorrectos." });
      }

      // Check account status - must be active
      const userStatus = adminUser.estado || "activo";
      if (userStatus !== "activo") {
        addAuditLog(adminUser.id, "INTENTO_STATUS_INVALIDO", `Intento de acceso con cuenta en estado '${userStatus}': ${cleanEmail}`);
        return res.status(401).json({ error: "Correo o contraseña incorrectos." });
      }

      // Validate celular minimum of 10 digits
      const cellDigits = (adminUser.celular || "").replace(/\D/g, "");
      if (cellDigits.length < 10) {
        addAuditLog(adminUser.id, "FALLO_CELULAR_INVALIDO", `La cuenta de ${adminUser.nombre} (${cleanEmail}) no posee celular de formato válido superior a 10 dígitos.`);
        return res.status(401).json({ error: "Correo o contraseña incorrectos." });
      }

      // Hash user-provided password and compare
      const inputHash = hashPassword(cleanPassword);

      if (adminUser.passwordHash === inputHash) {
        // SUCCESSFUL LOGIN:
        const tokenPrefix = userRole === "cliente" ? "token_client_" : "token_admin_";
        const token = `${tokenPrefix}${crypto.randomBytes(24).toString("hex")}`;
        
        // Update DB logs and reset counters
        updateDb((database) => {
          database.users[adminUserIndex].failedLoginAttempts = 0;
          database.users[adminUserIndex].lockedUntil = null;
          database.users[adminUserIndex].lastLogin = new Date().toISOString();
          database.users[adminUserIndex].updatedAt = new Date().toISOString();
        });

        // Save token session details
        ACTIVE_SESSIONS[token] = {
          userId: adminUser.id,
          nombre: adminUser.nombre,
          email: adminUser.email,
          rol: adminUser.rol,
          mustChangePassword: adminUser.mustChangePassword,
          lastUsed: Date.now()
        };

        addAuditLog(adminUser.id, "LOGIN_EXITOSO", `Inicio de sesión exitoso para ${adminUser.nombre} (${cleanEmail}).`);

        return res.json({
          success: true,
          token,
          message: "Inicio de sesión exitoso.",
          user: {
            id: adminUser.id,
            nombre: adminUser.nombre,
            email: adminUser.email,
            rol: adminUser.rol,
            mustChangePassword: adminUser.mustChangePassword
          }
        });

      } else {
        // FAILED LOGIN ATTEMPT:
        const newFailAttempts = adminUser.failedLoginAttempts + 1;
        let isNowLocked = false;
        let lockUntilTimeStr: string | null = null;

        updateDb((database) => {
          database.users[adminUserIndex].failedLoginAttempts = newFailAttempts;
          database.users[adminUserIndex].updatedAt = new Date().toISOString();

          if (newFailAttempts >= 5) {
            const lockTime = new Date();
            lockTime.setMinutes(lockTime.getMinutes() + 30); // 30 minutes penalties
            lockUntilTimeStr = lockTime.toISOString();
            database.users[adminUserIndex].lockedUntil = lockUntilTimeStr;
            isNowLocked = true;
          }
        });

        if (isNowLocked) {
          addAuditLog(adminUser.id, "BLOQUEO_CUENTA", `La cuenta de ${adminUser.nombre} (${cleanEmail}) fue bloqueada temporalmente por 30 minutos tras alcanzar 5 fallos recurrentes.`);
          return res.status(403).json({ 
            error: "Demasiados intentos fallidos. Intenta nuevamente en 30 minutos." 
          });
        } else {
          addAuditLog(adminUser.id, "INTENTO_FALLIDO", `Intento de acceso fallido (${newFailAttempts}/5) para ${adminUser.nombre} (${cleanEmail}).`);
          return res.status(401).json({ 
            error: "Correo o contraseña incorrectos." 
          });
        }
      }
    } catch (err) {
      console.error("Login fatal internal error:", err);
      return res.status(401).json({ error: "Correo o contraseña incorrectos." });
    }
  });

  // DEVELOPMENT HELPER: Reset all administrative user locks & failed counter immediately for easy testing
  app.post("/api/auth/unlock-dev", (req, res) => {
    updateDb((database) => {
      database.users.forEach((u) => {
        u.failedLoginAttempts = 0;
        u.lockedUntil = null;
        u.updatedAt = new Date().toISOString();
      });
    });
    addAuditLog("sistema", "UNLOCK_DEV_MUNDO", "Se han restablecido todos los bloqueos y contadores de intentos fallidos de los administradores con fines de desarrollo.");
    res.json({ success: true, message: "Todos los bloqueos de seguridad han sido eliminados. Puedes probar nuevamente." });
  });

  app.post("/api/auth/logout", (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.substring(7);
      const session = ACTIVE_SESSIONS[token];
      if (session) {
        addAuditLog(session.userId, "LOGOUT_SESION", `Sesión cerrada de forma voluntaria para ${session.nombre}.`);
        delete ACTIVE_SESSIONS[token];
      }
    }
    res.json({ success: true, message: "Sesión cerrada correctamente." });
  });

  // Secure Password Generator for approved client users
  function generateSecurePassword(): string {
    const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const lower = "abcdefghijkmnopqrstuvwxyz";
    const digits = "23456789";
    const specials = "!@#$^*%&";
    const pool = upper + lower + digits + specials;
    let pwd = [
      upper[Math.floor(Math.random() * upper.length)],
      lower[Math.floor(Math.random() * lower.length)],
      digits[Math.floor(Math.random() * digits.length)],
      specials[Math.floor(Math.random() * specials.length)]
    ];
    for (let i = 0; i < 8; i++) {
      pwd.push(pool[Math.floor(Math.random() * pool.length)]);
    }
    return pwd.sort(() => 0.5 - Math.random()).join("");
  }

  // --- CLIENT PUBLIC / ACCOUNT ACCESS CORNER ---

  // 1. PUBLIC: Request platform access ("Solicitar acceso")
  app.post("/api/public/client-requests", (req, res) => {
    try {
      const { nombre, email, celular, nombreNegocio, tipoNegocio, paginaInteresadaId, presupuesto, mensaje } = req.body;
      
      const cleanNombre = sanitizeString(nombre);
      const cleanEmail = sanitizeString(email).trim().toLowerCase();
      const cleanCelular = sanitizeString(celular).replace(/\D/g, "");
      const cleanNombreNegocio = sanitizeString(nombreNegocio);
      const cleanTipoNegocio = sanitizeString(tipoNegocio);
      const cleanPaginaId = sanitizeString(paginaInteresadaId);
      const numPresupuesto = parseFloat(presupuesto) || 0;
      const cleanMensaje = sanitizeString(mensaje);

      // Backend Validations
      if (!cleanNombre) {
        return res.status(400).json({ error: "El nombre completo es requerido." });
      }
      if (!isValidEmail(cleanEmail)) {
        return res.status(400).json({ error: "El correo electrónico debe tener un formato válido." });
      }
      if (cleanCelular.length < 10) {
        return res.status(400).json({ error: "El celular debe contener un número válido de mínimo 10 dígitos." });
      }
      if (cleanMensaje.length < 10) {
        return res.status(400).json({ error: "El mensaje debe poseer al menos 10 caracteres explicativos." });
      }

      const db = getDb();
      if (cleanPaginaId && cleanPaginaId !== "Personalizada" && cleanPaginaId !== "Personalizado") {
        const targetWebsite = db.websites.find(w => w.id === cleanPaginaId);
        if (!targetWebsite) {
          return res.status(400).json({ error: "La página web indicada no existe en nuestro catálogo actual." });
        }
      }

      const newRequest: ClientRequest = {
        id: `req_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        nombre: cleanNombre,
        email: cleanEmail,
        celular: celular ? sanitizeString(celular) : "", // safe formatting
        nombreNegocio: cleanNombreNegocio || "No especificado",
        tipoNegocio: cleanTipoNegocio || "No especificado",
        paginaInteresadaId: cleanPaginaId || "Personalizada",
        presupuesto: numPresupuesto,
        mensaje: cleanMensaje,
        estado: "pendiente",
        motivoRechazo: null,
        aprobadoPor: null,
        fechaSolicitud: new Date().toISOString(),
        fechaAprobacion: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      updateDb((database) => {
        database.client_requests.push(newRequest);
      });

      addAuditLog("anonimo", "SOLICITUD_CLIENTE_CREADA", `Solicitud de acceso enviada por ${cleanNombre} (${cleanEmail}) interesando la página: ${cleanPaginaId}`);

      return res.status(201).json({
        success: true,
        message: "Tu solicitud fue enviada. Nuestro equipo revisará la información y te contactará pronto."
      });
    } catch (err) {
      console.error("Public access request error:", err);
      return res.status(500).json({ error: "Hubo un error interno al registrar su solicitud de acceso." });
    }
  });

  // 2. PUBLIC: Guest compra checkout
  app.post("/api/public/guest-contact-purchase", (req, res) => {
    try {
      const { nombre, email, celular, websiteId, mensaje } = req.body;
      const cleanNombre = sanitizeString(nombre);
      const cleanEmail = sanitizeString(email).trim().toLowerCase();
      const cleanPhone = sanitizeString(celular);
      const cleanMsg = sanitizeString(mensaje);

      if (!cleanNombre) {
        return res.status(400).json({ error: "El nombre completo es requerido." });
      }
      if (!isValidEmail(cleanEmail)) {
        return res.status(400).json({ error: "El correo electrónico debe ser válido." });
      }
      const numDigits = cleanPhone.replace(/\D/g, "");
      if (numDigits.length < 10) {
        return res.status(400).json({ error: "El celular debe contener como mínimo 10 dígitos numéricos." });
      }

      const db = getDb();
      const targetWeb = db.websites.find(w => w.id === websiteId);
      if (!targetWeb) {
        return res.status(404).json({ error: "La plantilla o página web indicada no existe en el catálogo." });
      }

      // Record as lead
      const newLead: ClientLead = {
        id: `lead_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        nombre: cleanNombre,
        telefono: cleanPhone,
        email: cleanEmail,
        tipoNegocio: "Compra como Invitado",
        presupuesto: targetWeb.precio,
        mensaje: `Compra rápida como Invitado: ${cleanMsg || "Sin observaciones adicionales."}. Página solicitada: ${targetWeb.titulo}.`,
        paginaInteresada: targetWeb.titulo,
        estado: "Nuevo",
        fechaContacto: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      updateDb((database) => {
        database.clients.unshift(newLead);
      });

      addAuditLog("anonimo", "COMPRA_INVITADO_ENVIADA", `Solicitud de compra como invitado recibida para '${targetWeb.titulo}' de ${cleanNombre} (${cleanEmail}).`);

      return res.status(201).json({
        success: true,
        message: "Tu solicitud de contacto para la compra fue enviada de forma exitosa. Nos pondremos en contacto a la brevedad."
      });
    } catch (err) {
      console.error("Guest purchase error:", err);
      return res.status(500).json({ error: "Ocurrió un error al registrar la solicitud como invitado." });
    }
  });

  // --- ADMINISTRATOR API MODULE: CLIENT REQUEST MANAGING ---

  // 3. ADMIN: Get clientrequests list
  app.get("/api/admin/client-requests", requireAdmin, (req, res) => {
    try {
      const db = getDb();
      return res.json({ success: true, requests: db.client_requests || [] });
    } catch (err) {
      return res.status(500).json({ error: "Fallo al consultar solicitudes de cliente." });
    }
  });

  // 4. ADMIN: Approve request & create client credential account safely
  app.post("/api/admin/client-requests/:id/approve", requireAdmin, (req, res) => {
    try {
      const { id } = req.params;
      const adminSession = (req as any).user;

      const db = getDb();
      const reqIndex = db.client_requests.findIndex(r => r.id === id);
      if (reqIndex === -1) {
        return res.status(404).json({ error: "Solicitud no encontrada." });
      }

      const clientReq = db.client_requests[reqIndex];
      if (clientReq.estado !== "pendiente") {
        return res.status(400).json({ error: "Esta solicitud ya ha sido procesada previamente." });
      }

      // Check if user already exists
      const userExists = db.users.some(u => u.email.toLowerCase() === clientReq.email.toLowerCase());
      if (userExists) {
        return res.status(400).json({ error: "Ya existe un usuario registrado en la plataforma con este correo electrónico." });
      }

      // Generate secure safe temporary password
      const tempPassword = generateSecurePassword();

      // Create user credential
      const newClientUser: User = {
        id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        nombre: clientReq.nombre,
         email: clientReq.email,
        celular: clientReq.celular,
        passwordHash: hashPassword(tempPassword),
        rol: "cliente",
        estado: "activo",
        mustChangePassword: true,
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLogin: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      updateDb((database) => {
        database.client_requests[reqIndex].estado = "aprobado";
        database.client_requests[reqIndex].aprobadoPor = adminSession.userId;
        database.client_requests[reqIndex].fechaAprobacion = new Date().toISOString();
        database.client_requests[reqIndex].updatedAt = new Date().toISOString();
        
        database.users.push(newClientUser);

        // Map request context into standard clients catalog for CRM logs
        const lead: ClientLead = {
          id: `lead_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          nombre: clientReq.nombre,
          telefono: clientReq.celular,
          email: clientReq.email,
          tipoNegocio: clientReq.tipoNegocio || "Dato no proporcionado",
          presupuesto: clientReq.presupuesto,
          mensaje: `Cuenta de cliente aprobada de forma manual. Negocio: ${clientReq.nombreNegocio}. Comentarios: ${clientReq.mensaje}.`,
          paginaInteresada: clientReq.paginaInteresadaId,
          estado: "Interesado",
          fechaContacto: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        database.clients.unshift(lead);
      });

      addAuditLog(adminSession.userId, "CLIENTE_APROBADO", `Admin aprobó solicitud de acceso y creó cuenta de cliente para: ${clientReq.nombre} (${clientReq.email}).`);

      return res.json({
        success: true,
        message: "Cliente aprobado y cuenta configurada de forma segura.",
        tempPassword
      });
    } catch (err) {
      console.error("Error approving client request:", err);
      return res.status(500).json({ error: "Fallo al procesar la aprobación de cliente." });
    }
  });

  // 5. ADMIN: Reject request
  app.post("/api/admin/client-requests/:id/reject", requireAdmin, (req, res) => {
    try {
      const { id } = req.params;
      const { motivoRechazo } = req.body;
      const adminSession = (req as any).user;

      const db = getDb();
      const reqIndex = db.client_requests.findIndex(r => r.id === id);
      if (reqIndex === -1) {
        return res.status(404).json({ error: "Solicitud no encontrada." });
      }

      const clientReq = db.client_requests[reqIndex];
      if (clientReq.estado !== "pendiente") {
        return res.status(400).json({ error: "Esta solicitud ya ha sido calificada." });
      }

      const reason = sanitizeString(motivoRechazo) || "No cumple con los requisitos comerciales mínimos.";

      updateDb((database) => {
        database.client_requests[reqIndex].estado = "rechazado";
        database.client_requests[reqIndex].motivoRechazo = reason;
        database.client_requests[reqIndex].updatedAt = new Date().toISOString();
      });

      addAuditLog(adminSession.userId, "CLIENTE_RECHAZADO", `Se rechazó la solicitud de acceso para ${clientReq.nombre} (${clientReq.email}). Motivo: ${reason}`);

      return res.json({
        success: true,
        message: "Solicitud de acceso denegada y guardada."
      });
    } catch (err) {
      console.error("Error rejecting client request:", err);
      return res.status(500).json({ error: "Error al registrar el rechazo de la solicitud." });
    }
  });

  // 6. ADMIN: Get all client purchase orders
  app.get("/api/admin/orders", requireAdmin, (req, res) => {
    try {
      const db = getDb();
      return res.json({ success: true, orders: db.orders || [] });
    } catch (err) {
      return res.status(500).json({ error: "No se pudieron obtener las órdenes de compra." });
    }
  });

  // 7. ADMIN: Update client purchase order status
  app.put("/api/admin/orders/:id/status", requireAdmin, (req, res) => {
    try {
      const { id } = req.params;
      const { estado, observaciones } = req.body;
      const adminSession = (req as any).user;

      const allowedStates = ["Pendiente", "En revisión", "Reservada", "Pagada", "Entregada", "Cancelada"];
      if (!allowedStates.includes(estado)) {
        return res.status(400).json({ error: "Estado de orden provisto no es válido." });
      }

      const db = getDb();
      const orderIndex = db.orders.findIndex(o => o.id === id);
      if (orderIndex === -1) {
        return res.status(404).json({ error: "Orden de compra no encontrada." });
      }

      const order = db.orders[orderIndex];
      const previousState = order.estado;

      updateDb((database) => {
        database.orders[orderIndex].estado = estado as any;
        if (observaciones !== undefined) {
          database.orders[orderIndex].observaciones = sanitizeString(observaciones);
        }
        database.orders[orderIndex].updatedAt = new Date().toISOString();

        if (estado === "Pagada" || estado === "Entregada") {
          database.orders[orderIndex].fechaPago = database.orders[orderIndex].fechaPago || new Date().toISOString();
          if (estado === "Entregada") {
            database.orders[orderIndex].fechaEntrega = database.orders[orderIndex].fechaEntrega || new Date().toISOString();
          }
          // Change website status to sold (vendida)
          const webIdx = database.websites.findIndex(w => w.id === order.websiteId);
          if (webIdx !== -1) {
            database.websites[webIdx].estado = "vendida";
            database.websites[webIdx].updatedAt = new Date().toISOString();
            addAuditLog("sistema", "ESTADO_PAGINA_CAMBIADO", `Página '${database.websites[webIdx].titulo}' modificada automáticamente a 'vendida' debido al cobro de orden ${id}.`);
          }
        } else if (estado === "Cancelada") {
          // Re-release page back to available (disponible)
          const webIdx = database.websites.findIndex(w => w.id === order.websiteId);
          if (webIdx !== -1) {
            database.websites[webIdx].estado = "disponible";
            database.websites[webIdx].updatedAt = new Date().toISOString();
            addAuditLog("sistema", "ESTADO_PAGINA_CAMBIADO", `Página '${database.websites[webIdx].titulo}' liberada nuevamente a 'disponible' debido al rechazo/cancelación de orden.`);
          }
        } else if (estado === "Reservada") {
          // Keep page marked as reservada
          const webIdx = database.websites.findIndex(w => w.id === order.websiteId);
          if (webIdx !== -1) {
            database.websites[webIdx].estado = "reservada";
            database.websites[webIdx].updatedAt = new Date().toISOString();
            addAuditLog("sistema", "ESTADO_PAGINA_CAMBIADO", `Página '${database.websites[webIdx].titulo}' marcada como reservada por orden.`);
          }
        }
      });

      addAuditLog(adminSession.userId, "CAMBIO_ESTADO_ORDEN", `Admin actualizó orden ${id} de '${previousState}' a '${estado}'.`);

      return res.json({ success: true, message: "Estado de orden de compra actualizado correctamente." });
    } catch (err) {
      console.error("Error setting order status:", err);
      return res.status(500).json({ error: "Fallo al alternar estado de la compra." });
    }
  });


  // --- APPROVED CLIENT API DASHBOARDS ---

  // 8. CLIENT: Fetch dashboard content details
  app.get("/api/client/dashboard", requireClient, (req, res) => {
    try {
      const clientSession = (req as any).user;
      const db = getDb();

      const user = db.users.find(u => u.id === clientSession.userId);
      if (!user) {
        return res.status(404).json({ error: "Usuario cliente no existe." });
      }

      const clientOrders = db.orders.filter(o => o.clienteId === clientSession.userId);
      const clientRequests = db.client_requests.filter(r => r.email.toLowerCase() === clientSession.email.toLowerCase());
      const websites = db.websites;

      return res.json({
        success: true,
        client: {
          id: user.id,
          nombre: user.nombre,
          email: user.email,
          celular: user.celular,
          createdAt: user.createdAt
        },
        orders: clientOrders,
        requests: clientRequests,
        websites
      });
    } catch (err) {
      console.error("Client dashboard loading failed:", err);
      return res.status(500).json({ error: "No se pudieron recuperar los datos comerciales del cliente." });
    }
  });

  // 9. CLIENT: Place dynamic buying/reserving orders
  app.post("/api/client/orders", requireClient, (req, res) => {
    try {
      const { websiteId, metodoContacto, observaciones } = req.body;
      const clientSession = (req as any).user;

      if (!websiteId || !metodoContacto) {
        return res.status(400).json({ error: "Por favor define la página web de interés y el método de contacto preferido." });
      }

      const db = getDb();
      const webIdx = db.websites.findIndex(w => w.id === websiteId);
      if (webIdx === -1) {
        return res.status(404).json({ error: "Página web solicitada no existe." });
      }

      const website = db.websites[webIdx];
      if (website.estado === "vendida" || website.estado === "reservada") {
        return res.status(400).json({ error: "Esta página web ya no está disponible para compra o reserva." });
      }

      const newOrder: Order = {
        id: `ord_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        clienteId: clientSession.userId,
        websiteId,
        precio: website.precio,
        estado: "Pendiente",
        metodoContacto: sanitizeString(metodoContacto),
        observaciones: sanitizeString(observaciones || ""),
        fechaOrden: new Date().toISOString(),
        fechaPago: null,
        fechaEntrega: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      updateDb((database) => {
        // Change websiteStatus automatically to reservada to avoid race conditions
        database.websites[webIdx].estado = "reservada";
        database.websites[webIdx].updatedAt = new Date().toISOString();

        database.orders.push(newOrder);
      });

      addAuditLog("sistema", "ESTADO_PAGINA_CAMBIADO", `El estado de la plantilla '${website.titulo}' ha cambiado a 'reservada' automáticamente.`);
      addAuditLog(clientSession.userId, "PAGINA_RESERVADA", `Página reservada/comprada: '${website.titulo}' por cliente aprobado ${clientSession.nombre}.`);

      return res.status(201).json({
        success: true,
        message: "Tu orden de compra o reserva fue registrada. El equipo revisará el cobro y liberará la instalación.",
        order: newOrder
      });
    } catch (err) {
      console.error("Order registration error:", err);
      return res.status(500).json({ error: "Error de servidor al levantar orden de compra." });
    }
  });

  // Verify token status (returns user context)
  app.get("/api/auth/verify", (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ valid: false });
    }
    const token = authHeader.substring(7);
    const session = ACTIVE_SESSIONS[token];
    if (!session) {
      return res.status(401).json({ valid: false });
    }
    res.json({ valid: true, user: session });
  });


  // 8. --- ADMIN ROUTES: Require Authentication ---

  // Dashboard overall analytical metrics
  app.get("/api/admin/metrics", requireAdmin, (req, res) => {
    const db = getDb();
    
    const totalWebsites = db.websites.length;
    const totalClients = db.clients.length;
    const totalMessages = db.messages.length;
    
    // Revenue estimates sum of sold packages/templates
    const estimatedSales = db.clients
      .filter(c => c.estado === "Vendido")
      .reduce((sum, current) => sum + (current.presupuesto || 0), 0);
    
    // In-negotiation estimate
    const pipelineCapital = db.clients
      .filter(c => c.estado === "En negociación" || c.estado === "Interesado")
      .reduce((sum, curr) => sum + (curr.presupuesto || 0), 0);

    const activeChatbotConversations = db.chatbot_logs.length;

    // Categorization counts
    const categoryBreakdown: Record<string, number> = {};
    db.websites.forEach(w => {
      categoryBreakdown[w.categoria] = (categoryBreakdown[w.categoria] || 0) + 1;
    });

    res.json({
      totalWebsites,
      totalClients,
      totalMessages,
      estimatedSales,
      pipelineCapital,
      activeChatbotConversations,
      categoryBreakdown
    });
  });

  // Websites management CRUD
  app.post("/api/admin/websites", requireAdmin, (req, res) => {
    try {
      const { titulo, descripcion, categoria, precio, imagenPrincipal, galeria, demoUrl, archivoUrl, caracteristicas, estado } = req.body;
      const sessionUser = (req as any).user;

      if (!titulo || !descripcion || !categoria || !precio) {
        return res.status(400).json({ error: "Título, descripción, categoría y precio son obligatorios." });
      }

      let newSite: Website | null = null;
      updateDb((db) => {
        newSite = {
          id: `web_${Date.now()}`,
          titulo: sanitizeString(titulo),
          descripcion: sanitizeString(descripcion),
          categoria: sanitizeString(categoria),
          precio: Number(precio) || 0,
          imagenPrincipal: sanitizeString(imagenPrincipal) || "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=800",
          galeria: Array.isArray(galeria) ? galeria.map(sanitizeString) : [],
          demoUrl: sanitizeString(demoUrl) || "",
          archivoUrl: sanitizeString(archivoUrl) || "",
          caracteristicas: Array.isArray(caracteristicas) ? caracteristicas.map(sanitizeString) : [],
          estado: estado || "disponible",
          creadoPor: sessionUser.nombre,
          fechaPublicacion: new Date().toISOString().split("T")[0],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        db.websites.push(newSite);
      });

      addAuditLog(sessionUser.userId, "CREACION_PAGINA", `Se creó la nueva plantilla de página web: ${titulo} en categoría ${categoria}.`);

      res.status(201).json({ success: true, website: newSite });
    } catch (err) {
      res.status(500).json({ error: "Error de servidor creando la página." });
    }
  });

  app.put("/api/admin/websites/:id", requireAdmin, (req, res) => {
    try {
      const { id } = req.params;
      const { titulo, descripcion, categoria, precio, imagenPrincipal, galeria, demoUrl, archivoUrl, caracteristicas, estado } = req.body;
      const sessionUser = (req as any).user;

      let updatedSite: Website | null = null;
      let found = false;

      updateDb((db) => {
        const index = db.websites.findIndex(w => w.id === id);
        if (index !== -1) {
          found = true;
          db.websites[index] = {
            ...db.websites[index],
            titulo: titulo ? sanitizeString(titulo) : db.websites[index].titulo,
            descripcion: descripcion ? sanitizeString(descripcion) : db.websites[index].descripcion,
            categoria: categoria ? sanitizeString(categoria) : db.websites[index].categoria,
            precio: precio !== undefined ? Number(precio) : db.websites[index].precio,
            imagenPrincipal: imagenPrincipal !== undefined ? sanitizeString(imagenPrincipal) : db.websites[index].imagenPrincipal,
            galeria: Array.isArray(galeria) ? galeria.map(sanitizeString) : db.websites[index].galeria,
            demoUrl: demoUrl !== undefined ? sanitizeString(demoUrl) : db.websites[index].demoUrl,
            archivoUrl: archivoUrl !== undefined ? sanitizeString(archivoUrl) : db.websites[index].archivoUrl,
            caracteristicas: Array.isArray(caracteristicas) ? caracteristicas.map(sanitizeString) : db.websites[index].caracteristicas,
            estado: estado || db.websites[index].estado,
            updatedAt: new Date().toISOString()
          };
          updatedSite = db.websites[index];
        }
      });

      if (!found) return res.status(404).json({ error: "Página no encontrada." });

      addAuditLog(sessionUser.userId, "EDICION_PAGINA", `Se actualizó la plantilla de página web: ${titulo || id}.`);

      res.json({ success: true, website: updatedSite });
    } catch (err) {
      res.status(500).json({ error: "Error de servidor editando la página." });
    }
  });

  app.delete("/api/admin/websites/:id", requireAdmin, (req, res) => {
    try {
      const { id } = req.params;
      const sessionUser = (req as any).user;

      let found = false;
      let pageTitle = "";

      updateDb((db) => {
        const index = db.websites.findIndex(w => w.id === id);
        if (index !== -1) {
          found = true;
          pageTitle = db.websites[index].titulo;
          db.websites.splice(index, 1);
        }
      });

      if (!found) return res.status(404).json({ error: "Plantilla no encontrada." });

      addAuditLog(sessionUser.userId, "ELIMINACION_PAGINA", `Se eliminó la plantilla de página web '${pageTitle}' por completo de la base de datos.`);

      res.json({ success: true, message: "Registro eliminado correctamente." });
    } catch (err) {
      res.status(500).json({ error: "Error de servidor eliminando el registro." });
    }
  });

  // Clients leads management
  app.get("/api/admin/clients", requireAdmin, (req, res) => {
    const db = getDb();
    res.json(db.clients);
  });

  app.put("/api/admin/clients/:id/status", requireAdmin, (req, res) => {
    try {
      const { id } = req.params;
      const { estado } = req.body;
      const sessionUser = (req as any).user;

      const validStates = ["Nuevo", "Contactado", "Interesado", "En negociación", "Vendido", "No interesado"];
      if (!estado || !validStates.includes(estado)) {
        return res.status(400).json({ error: "Estado de cliente inválido." });
      }

      let found = false;
      let clientName = "";

      updateDb((db) => {
        const index = db.clients.findIndex(c => c.id === id);
        if (index !== -1) {
          found = true;
          clientName = db.clients[index].nombre;
          db.clients[index].estado = estado;
          db.clients[index].updatedAt = new Date().toISOString();
        }
      });

      if (!found) return res.status(404).json({ error: "Cliente lead no encontrado." });

      addAuditLog(sessionUser.userId, "CAMBIO_ESTADO_CLIENTE", `Se modificó el estado del cliente ${clientName} a '${estado}'.`);

      res.json({ success: true, message: "Estado de cliente modificado con éxito." });
    } catch (err) {
      res.status(500).json({ error: "Error al actualizar el cliente." });
    }
  });

  // Messages management
  app.get("/api/admin/messages", requireAdmin, (req, res) => {
    const db = getDb();
    res.json(db.messages);
  });

  app.put("/api/admin/messages/:id/respondido", requireAdmin, (req, res) => {
    try {
      const { id } = req.params;
      const { respondido } = req.body;
      const sessionUser = (req as any).user;

      let found = false;
      let senderName = "";

      updateDb((db) => {
        const index = db.messages.findIndex(m => m.id === id);
        if (index !== -1) {
          found = true;
          senderName = db.messages[index].nombre;
          db.messages[index].respondido = !!respondido;
        }
      });

      if (!found) return res.status(404).json({ error: "Mensaje no encontrado." });

      addAuditLog(sessionUser.userId, "MENSAJE_MARCADO_RESPONDIDO", `Se marcó el mensaje remitido por ${senderName} como respondido (${respondido}).`);

      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Error actualizando mensaje." });
    }
  });

  app.delete("/api/admin/messages/:id", requireAdmin, (req, res) => {
    try {
      const { id } = req.params;
      const sessionUser = (req as any).user;
      let found = false;

      updateDb((db) => {
        const index = db.messages.findIndex(m => m.id === id);
        if (index !== -1) {
          found = true;
          db.messages.splice(index, 1);
        }
      });

      if (!found) return res.status(404).json({ error: "Mensaje no encontrado." });

      addAuditLog(sessionUser.userId, "MENSAJE_ELIMINADO", `Se eliminó permanentemente un mensaje del buzón de entrada.`);

      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Error eliminando el mensaje." });
    }
  });

  // Promotions management CRUD
  app.get("/api/admin/promotions", requireAdmin, (req, res) => {
    const db = getDb();
    res.json(db.promotions);
  });

  app.post("/api/admin/promotions", requireAdmin, (req, res) => {
    try {
      const { titulo, descripcion, descuento, fechaInicio, fechaFin, activa } = req.body;
      const sessionUser = (req as any).user;

      if (!titulo || !descuento) {
        return res.status(400).json({ error: "Título y porcentaje de descuento son requeridos." });
      }

      let newPromo: Promotion | null = null;
      updateDb((db) => {
        newPromo = {
          id: `promo_${Date.now()}`,
          titulo: sanitizeString(titulo),
          descripcion: sanitizeString(descripcion) || "",
          descuento: Number(descuento) || 0,
          fechaInicio: fechaInicio || new Date().toISOString().split("T")[0],
          fechaFin: fechaFin || new Date().toISOString().split("T")[0],
          activa: activa !== undefined ? !!activa : true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        db.promotions.unshift(newPromo);
      });

      addAuditLog(sessionUser.userId, "CREACION_PROMOCION", `Se ha creado una nueva oferta promocional: ${titulo} de ${descuento}% de descuento.`);

      res.status(201).json({ success: true, promotion: newPromo });
    } catch (err) {
      res.status(500).json({ error: "Error de servidor al guardar la promoción." });
    }
  });

  app.put("/api/admin/promotions/:id", requireAdmin, (req, res) => {
    try {
      const { id } = req.params;
      const { titulo, descripcion, descuento, fechaInicio, fechaFin, activa } = req.body;
      const sessionUser = (req as any).user;

      let updatedPromo: Promotion | null = null;
      let found = false;

      updateDb((db) => {
        const index = db.promotions.findIndex(p => p.id === id);
        if (index !== -1) {
          found = true;
          db.promotions[index] = {
            ...db.promotions[index],
            titulo: titulo ? sanitizeString(titulo) : db.promotions[index].titulo,
            descripcion: descripcion !== undefined ? sanitizeString(descripcion) : db.promotions[index].descripcion,
            descuento: descuento !== undefined ? Number(descuento) : db.promotions[index].descuento,
            fechaInicio: fechaInicio || db.promotions[index].fechaInicio,
            fechaFin: fechaFin || db.promotions[index].fechaFin,
            activa: activa !== undefined ? !!activa : db.promotions[index].activa,
            updatedAt: new Date().toISOString()
          };
          updatedPromo = db.promotions[index];
        }
      });

      if (!found) return res.status(404).json({ error: "Promoción no encontrada." });

      addAuditLog(sessionUser.userId, "EDICION_PROMOCION", `Se editó la promoción: ${titulo || id}`);

      res.json({ success: true, promotion: updatedPromo });
    } catch (err) {
      res.status(500).json({ error: "Error editando promoción." });
    }
  });

  app.delete("/api/admin/promotions/:id", requireAdmin, (req, res) => {
    try {
      const { id } = req.params;
      const sessionUser = (req as any).user;
      let found = false;

      updateDb((db) => {
        const index = db.promotions.findIndex(p => p.id === id);
        if (index !== -1) {
          found = true;
          db.promotions.splice(index, 1);
        }
      });

      if (!found) return res.status(404).json({ error: "Promoción no encontrada." });

      addAuditLog(sessionUser.userId, "ELIMINACION_PROMOCION", `Se eliminó una promoción por completo.`);

      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Error eliminando la promoción." });
    }
  });

  // Dynamic Agency Settings Config Update
  app.put("/api/admin/config", requireAdmin, (req, res) => {
    try {
      const { nombreAgencia, whatsapp, correoContacto, facebookUrl, instagramUrl, linkedinUrl, logoUrl, coloresPrincipales, textoHero, textoSlogan, chatbotWelcome } = req.body;
      const sessionUser = (req as any).user;

      updateDb((db) => {
        db.config = {
          nombreAgencia: nombreAgencia ? sanitizeString(nombreAgencia) : db.config.nombreAgencia,
          whatsapp: whatsapp ? sanitizeString(whatsapp).replace(/\D/g, "") : db.config.whatsapp,
          correoContacto: correoContacto ? sanitizeString(correoContacto) : db.config.correoContacto,
          facebookUrl: facebookUrl !== undefined ? sanitizeString(facebookUrl) : db.config.facebookUrl,
          instagramUrl: instagramUrl !== undefined ? sanitizeString(instagramUrl) : db.config.instagramUrl,
          linkedinUrl: linkedinUrl !== undefined ? sanitizeString(linkedinUrl) : db.config.linkedinUrl,
          logoUrl: logoUrl !== undefined ? sanitizeString(logoUrl) : db.config.logoUrl,
          coloresPrincipales: coloresPrincipales || db.config.coloresPrincipales,
          textoHero: textoHero ? sanitizeString(textoHero) : db.config.textoHero,
          textoSlogan: textoSlogan ? sanitizeString(textoSlogan) : db.config.textoSlogan,
          chatbotWelcome: chatbotWelcome ? sanitizeString(chatbotWelcome) : db.config.chatbotWelcome
        };
      });

      addAuditLog(sessionUser.userId, "ACTUALIZACION_CONFIGURACION", "Se ha actualizado la parametrización tipográfica y corporativa de WebStudio AI.");

      res.json({ success: true, config: getDb().config });
    } catch (err) {
      res.status(500).json({ error: "Error al actualizar la configuración." });
    }
  });

  // Chatbot logs viewer (Admin)
  app.get("/api/admin/chatbot-logs", requireAdmin, (req, res) => {
    const db = getDb();
    res.json(db.chatbot_logs);
  });

  // Audit Logs viewer (Admin)
  app.get("/api/admin/audit-logs", requireAdmin, (req, res) => {
    const db = getDb();
    res.json(db.audit_logs);
  });

  // 9. --- VITE CONFIG & ASSETS MOUNTING ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`WebStudio AI Server running on http://localhost:${PORT}`);
  });
}

startServer();
