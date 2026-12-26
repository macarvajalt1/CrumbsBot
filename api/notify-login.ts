/**
 * Función serverless de Vercel: POST /api/notify-login
 *
 * Variables de entorno requeridas en Vercel (NUNCA en la app):
 * - FIREBASE_PROJECT_ID
 * - FIREBASE_CLIENT_EMAIL
 * - FIREBASE_PRIVATE_KEY      (con \n escapados)
 *
 * Opcionales para enviar correo de alerta con Resend:
 * - RESEND_API_KEY
 * - EMAIL_FROM                (ej. "CrumbsBot <no-reply@tudominio.com>")
 *
 * Dependencia para desplegar en Vercel:
 *   npm install firebase-admin
 */

interface ReqVercel {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: {
    sessionId?: string;
    dispositivo?: string;
    plataforma?: string;
  };
}

interface ResVercel {
  status(code: number): { json(body: unknown): void };
}

function leerIpReal(req: ReqVercel): string {
  const forwarded = req.headers['x-forwarded-for'];
  const valor = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (valor) return valor.split(',')[0].trim();
  const realIp = req.headers['x-real-ip'];
  return (Array.isArray(realIp) ? realIp[0] : realIp) ?? 'desconocida';
}

async function enviarCorreoResend(params: {
  para: string;
  dispositivo: string;
  ip: string;
  fecha: string;
}): Promise<boolean> {
  const apiKey = process.env['RESEND_API_KEY'];
  const from = process.env['EMAIL_FROM'];
  if (!apiKey || !from) return false;

  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from,
      to: [params.para],
      subject: 'Nuevo inicio de sesión en CrumbsBot',
      html: `
        <h2>Detectamos un nuevo inicio de sesión</h2>
        <p><strong>Dispositivo:</strong> ${params.dispositivo}</p>
        <p><strong>IP:</strong> ${params.ip}</p>
        <p><strong>Fecha:</strong> ${params.fecha}</p>
        <p>Si no fuiste tú, abre CrumbsBot → Ajustes → Sesiones y cierra esa sesión.</p>
      `
    })
  });
  return resp.ok;
}

export default async function handler(req: ReqVercel, res: ResVercel): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método no permitido.' });
    return;
  }

  const authHeader = req.headers['authorization'];
  const bearer = Array.isArray(authHeader) ? authHeader[0] : authHeader;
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
    const admin = await import('firebase-admin');
    if (admin.apps.length === 0) {
      admin.initializeApp({
        credential: admin.credential.cert({ projectId, clientEmail, privateKey })
      });
    }

    const decoded = await admin.auth().verifyIdToken(token);
    const uid = decoded.uid;
    const email = decoded.email ?? null;
    const sessionId = req.body?.sessionId ?? `srv-${Date.now()}`;
    const dispositivo = req.body?.dispositivo ?? 'Dispositivo desconocido';
    const plataforma = req.body?.plataforma ?? 'web';
    const ip = leerIpReal(req);
    const ahora = Date.now();

    const db = admin.firestore();
    const segSnap = await db.doc(`usuarios/${uid}/datos/seguridad`).get();
    const modoAcceso = segSnap.exists && segSnap.data()?.['modoAcceso'] === 'unico' ? 'unico' : 'varios';

    const sesionesSnap = await db.collection(`usuarios/${uid}/sesiones`).get();
    const sesiones = sesionesSnap.docs.map(d => d.data() as {
      id: string;
      ip: string;
      dispositivo: string;
      activa: boolean;
    });

    if (modoAcceso === 'unico') {
      const otraActiva = sesiones.some(s => s.activa && s.id !== sessionId);
      if (otraActiva) {
        res.status(409).json({
          error: 'Tu cuenta tiene el modo de un solo dispositivo activo y hay otra sesión abierta.'
        });
        return;
      }
    }

    const yaConocida = sesiones.some(s => s.id === sessionId || (s.ip === ip && s.dispositivo === dispositivo));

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

    let alertaCorreo = false;
    if (!yaConocida && email) {
      alertaCorreo = await enviarCorreoResend({
        para: email,
        dispositivo,
        ip,
        fecha: new Date(ahora).toLocaleString('es-EC')
      });
    }

    res.status(200).json({ ok: true, ip, alertaCorreo });
  } catch (error) {
    console.error('[notify-login] error:', error);
    res.status(401).json({ error: 'Token inválido o error verificando la sesión.' });
  }
}
