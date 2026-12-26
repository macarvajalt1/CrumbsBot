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
  status(code: number): { json(body: unknown): void };
}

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
        <h2>Se inició sesión en tu cuenta</h2>
        <p><strong>Dispositivo:</strong> ${escapar(dispositivo)}</p>
        <p><strong>IP:</strong> ${escapar(ip)}</p>
        <p><strong>Fecha:</strong> ${fecha}</p>
        <p>Si no fuiste tú, abre CrumbsBot → Ajustes → Sesiones y cierra esa sesión.</p>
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
      if (sesiones.docs.some(d => d.id !== sessionId && d.data()['activa'])) {
        res.status(409).json({
          error: 'Tu cuenta tiene el modo de un solo dispositivo activo y hay otra sesión abierta.'
        });
        return;
      }
    }

    const ahora = Date.now();
    await db.doc(`usuarios/${uid}/sesiones/${sessionId}`).set({
      id: sessionId,
      uid,
      email,
      dispositivo,
      plataforma,
      ip,
      creada: ahora,
      ultimaActividad: ahora,
      activa: true
    });

    const alertaCorreo = email ? await enviarCorreo(email, dispositivo, ip) : false;
    res.status(200).json({ ok: true, ip, alertaCorreo });
  } catch (error) {
    console.error('[notify-login] error:', error);
    res.status(401).json({ error: 'Token inválido o error verificando la sesión.' });
  }
}
