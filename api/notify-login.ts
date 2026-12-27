/**
 * Función serverless de Vercel: POST /api/notify-login
 * Registra la sesión y envía un correo en cada inicio de sesión desde la web.
 *
 * Variables de entorno en Vercel (NUNCA en la app):
 * - FIREBASE_PROJECT_ID
 * - FIREBASE_CLIENT_EMAIL
 * - FIREBASE_PRIVATE_KEY
 * - GMAIL_USER              (correo de Gmail que envía)
 * - GMAIL_APP_PASSWORD      (contraseña de aplicación de 16 letras)
 */
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import nodemailer from 'nodemailer';

interface ReqVercel {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: { sessionId?: string; dispositivo?: string; plataforma?: string };
}

interface ResVercel {
  setHeader(nombre: string, valor: string): void;
  status(code: number): { json(body: unknown): void; end(): void };
}

// orígenes desde los que llama la app instalada (Android e iOS)
const ORIGENES_APP = ['https://localhost', 'capacitor://localhost'];

const primero = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const escapar = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function enviarCorreo(para: string, dispositivo: string, ip: string): Promise<boolean> {
  const user = process.env['GMAIL_USER'];
  const pass = process.env['GMAIL_APP_PASSWORD'];
  if (!user || !pass) {
    console.warn('[notify-login] faltan GMAIL_USER o GMAIL_APP_PASSWORD');
    return false;
  }

  try {
    const transporte = nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
    const fecha = new Date().toLocaleString('es-EC', { timeZone: 'America/Guayaquil' });
    await transporte.sendMail({
      from: `"CrumbsBot" <${user}>`,
      to: para,
      subject: 'Nuevo inicio de sesión en CrumbsBot',
      html: `
        <div lang="es" style="margin:0;padding:24px 12px;background:#eef2ff;font-family:Arial,Helvetica,sans-serif;color:#1f2937">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden">
            <tr><td style="background:#4f46e5;padding:28px 24px;text-align:center;color:#ffffff">
              <div style="font-size:44px;line-height:1">🤖</div>
              <div style="font-size:22px;font-weight:bold;margin-top:8px">CrumbsBot</div>
              <div style="font-size:14px;margin-top:4px">Alerta de seguridad</div>
            </td></tr>
            <tr><td style="padding:24px">
              <h2 style="margin:0 0 8px;font-size:19px">Nuevo inicio de sesión</h2>
              <p style="margin:0 0 16px;font-size:14px;line-height:1.5">Se inició sesión en tu cuenta con estos datos:</p>
              <div style="background:#f5f7ff;border-radius:12px;padding:16px;font-size:14px;line-height:2">
                💻 <strong>Dispositivo:</strong> ${escapar(dispositivo)}<br>
                🌐 <strong>IP:</strong> ${escapar(ip)}<br>
                🕒 <strong>Fecha:</strong> ${fecha}
              </div>
              <p style="text-align:center;margin:24px 0 16px">
                <a href="https://crumbs-bot.vercel.app/tabs/sesiones" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;padding:12px 24px;border-radius:999px">Revisar mis sesiones</a>
              </p>
              <p style="margin:0;font-size:13px;line-height:1.5;color:#6b7280"><a href="https://crumbsbot-paginaof.vercel.app/" style="color:#4f46e5">Página oficial</a><br>¿Fuiste tú? No necesitas hacer nada. Si no, cierra esa sesión en Ajustes → Sesiones y cambia tu contraseña.</p>
            </td></tr>
          </table>
        </div>
      `
    });
    return true;
  } catch (error) {
    // un fallo del correo no debe impedir el ingreso
    console.error('[notify-login] no se pudo enviar el correo:', error);
    return false;
  }
}

export default async function handler(req: ReqVercel, res: ResVercel): Promise<void> {
  const origen = primero(req.headers['origin']);
  if (origen && ORIGENES_APP.includes(origen)) {
    res.setHeader('Access-Control-Allow-Origin', origen);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
  // el navegador del celular pregunta primero con OPTIONS
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método no permitido.' });
    return;
  }

  const bearer = primero(req.headers['authorization']);
  const token = bearer?.startsWith('Bearer ') ? bearer.slice(7) : null;
  if (!token) {
    res.status(401).json({ error: 'Falta token de autorización.' });
    return;
  }

  const projectId = process.env['FIREBASE_PROJECT_ID'];
  const clientEmail = process.env['FIREBASE_CLIENT_EMAIL'];
  const privateKey = process.env['FIREBASE_PRIVATE_KEY']?.replace(/\\n/g, '\n');
  if (!projectId || !clientEmail || !privateKey) {
    res.status(503).json({ error: 'Faltan credenciales de Firebase Admin en Vercel.' });
    return;
  }

  try {
    if (getApps().length === 0) {
      initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
    }

    const { uid, email = null } = await getAuth().verifyIdToken(token);
    const sessionId = req.body?.sessionId ?? `srv-${Date.now()}`;
    const dispositivo = req.body?.dispositivo ?? 'Dispositivo desconocido';
    const plataforma = req.body?.plataforma ?? 'web';
    const reenviada = primero(req.headers['x-forwarded-for']) ?? primero(req.headers['x-real-ip']);
    const ip = reenviada?.split(',')[0].trim() ?? 'desconocida';

    const db = getFirestore();
    const seguridad = await db.doc(`usuarios/${uid}/datos/seguridad`).get();

    if (seguridad.data()?.['modoAcceso'] === 'unico') {
      const sesiones = await db.collection(`usuarios/${uid}/sesiones`).get();
      // las sesiones vencidas ya no bloquean el ingreso
      const horas = Number(process.env['SESION_MAX_HORAS'] ?? '8') || 8;
      const limite = Date.now() - horas * 60 * 60 * 1000;
      const hayOtra = sesiones.docs.some(
        d => d.id !== sessionId && d.data()['activa'] && d.data()['creada'] > limite
      );
      if (hayOtra) {
        res.status(409).json({
          error: 'Tu cuenta tiene el modo de un solo dispositivo activo y hay otra sesión abierta.'
        });
        return;
      }
    }

    // ciudad aproximada según la IP (la entrega Vercel codificada)
    const ciudad = decodeURIComponent(primero(req.headers['x-vercel-ip-city']) ?? '');

    const ahora = Date.now();
    await db.doc(`usuarios/${uid}/sesiones/${sessionId}`).set({
      id: sessionId,
      uid,
      email,
      dispositivo,
      plataforma,
      ip,
      ciudad,
      creada: ahora,
      ultimaActividad: ahora,
      activa: true
    });

    // avisa en cada inicio de sesión
    const lugar = ciudad ? `${ip} (${ciudad})` : ip;
    const alertaCorreo = email ? await enviarCorreo(email, dispositivo, lugar) : false;
    res.status(200).json({ ok: true, ip, alertaCorreo });
  } catch (error) {
    console.error('[notify-login] error:', error);
    res.status(401).json({ error: 'Token inválido o error verificando la sesión.' });
  }
}