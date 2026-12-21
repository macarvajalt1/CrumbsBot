# CrumbsBot 🤖

App educativa de **Pensamiento Computacional** donde el estudiante resuelve retos programando el recorrido de un robot sobre un tablero de cuadrícula.

Desarrollada con **Ionic + Angular (standalone)**, **Capacitor**, **Firebase** (Auth + Firestore), **SQLite** y **Secure Storage**.

## Funcionalidades

- Inicio de sesión y registro con correo y contraseña (Firebase Authentication).
- Sesión con token JWT guardado en Secure Storage y duración máxima configurable.
- Rutas protegidas con Guards (`authGuard`, `sinSesionGuard`, `sessionGuard`).
- Retos de pensamiento computacional sobre un tablero de cuadrícula.
- Personalización del robot y del tema de la aplicación.
- Reglas de Firestore: cada usuario solo accede a sus propios datos.

## Estructura

```
src/app/
├── components/   # robot-avatar, robot-mini, tablero-cuadricula
├── core/
│   ├── guards/   # auth.guard.ts, session.guard.ts
│   ├── models/   # usuario, reto, robot-config, tema-config
│   ├── services/ # auth, storage, sqlite, retos, robot, tema
│   └── utils/    # simulador, trig, color
└── pages/        # login, tabs, inicio, retos, reto, robot, ajustes, acerca
```

## Instalación

Requisitos: [Node.js](https://nodejs.org/) y el Ionic CLI (`npm install -g @ionic/cli`).

1. Clonar el repositorio:

   ```bash
   git clone https://github.com/macarvajalt1/CrumbsBot.git crumbsbot
   cd crumbsbot
   ```

2. Instalar dependencias:

   ```bash
   npm install
   ```

3. Copiar `environment.ts` y `environment.prod.ts` (enviados por correo) en `src/environments/`, sin borrar `environment.example.ts`.

4. Ejecutar:

   ```bash
   ionic serve
   ```

   La app abre en `http://localhost:4200`.

## Autores

Proyecto grupal — Universidad Central del Ecuador.

- Michelle Carvajal
- Michael Pineida
- Elvis Santamaría
- Steven Juma