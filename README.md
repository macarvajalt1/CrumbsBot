# CrumbsBot 🤖

App educativa de **Pensamiento Computacional** donde el estudiante resuelve retos programando el recorrido de un robot sobre un tablero de cuadrícula.

Proyecto desarrollado con **Ionic + Angular (standalone components) + Capacitor**, autenticación y datos con **Firebase**, y almacenamiento local con **SQLite** y **Secure Storage**.

## Funcionalidades

- Inicio de sesión y registro con correo y contraseña (Firebase Authentication).
- Sesión con token JWT guardado de forma segura (Secure Storage) y duración máxima configurable.
- Rutas protegidas con **Guards** (`authGuard`, `sinSesionGuard`, `sessionGuard`).
- Retos de pensamiento computacional sobre un tablero de cuadrícula.
- Personalización del robot y del tema de la aplicación.
- Reglas de Firestore: cada usuario solo puede leer y escribir sus propios datos (`firestore.rules`).

## Estructura principal

```
src/
├── app/
│   ├── components/      # robot-avatar, robot-mini, tablero-cuadricula
│   ├── core/
│   │   ├── guards/      # auth.guard.ts, session.guard.ts
│   │   ├── models/      # usuario, reto, robot-config, tema-config...
│   │   ├── services/    # auth, storage, sqlite, retos, robot, tema
│   │   ├── utils/       # simulador, trig, color...
│   │   └── firebase.ts  # inicialización de Firebase
│   └── pages/           # login, tabs, inicio, retos, reto, robot, ajustes, acerca
└── environments/
    └── environment.example.ts   # plantilla de configuración
```

## Requisitos previos

- [Node.js](https://nodejs.org/) (versión LTS reciente) y npm
- Ionic CLI: `npm install -g @ionic/cli`
- Angular CLI: `npm install -g @angular/cli`

## Instalación y ejecución

1. **Clonar el repositorio** en una carpeta llamada `crumbsbot`:

   ```bash
   git clone <URL-DEL-REPOSITORIO> crumbsbot
   cd crumbsbot
   ```

2. **Instalar dependencias:**

   ```bash
   npm install
   ```

3. **Configurar las credenciales de Firebase** (⚠️ no se suben a GitHub):

   - Los archivos `environment.ts` y `environment.prod.ts` (con la configuración de Firebase) se entregan **por correo electrónico**, junto con las instrucciones.
   - Copiarlos dentro de `src/environments/`, **sin borrar** `environment.example.ts`.

   Si prefieres usar tu propio proyecto de Firebase, copia `environment.example.ts` como `environment.ts` y reemplaza los valores `PEGAR_AQUI` con tu `firebaseConfig` (Firebase Console → Configuración del proyecto → Tus apps → Web). Luego publica las reglas de `firestore.rules`.

4. **Ejecutar la app en el navegador:**

   ```bash
   ionic serve
   ```

   (o `npm start`). Se abre en `http://localhost:4200`.

## Compilar

```bash
npm run build
```

Para generar la app móvil con Capacitor:

```bash
ionic build
npx cap add android   # o ios
npx cap sync
npx cap open android
```

## Tecnologías

Ionic 9 · Angular 22 (standalone) · Capacitor 9 · Firebase (Auth + Firestore) · SQLite (`@capacitor-community/sqlite`, `jeep-sqlite`) · Secure Storage · TypeScript · RxJS

## Autores

Proyecto grupal — _agregar aquí los nombres de los integrantes_.
