# Turnero

Agenda de turnos online para barberías, peluquerías y centros de estética.
Un solo código, un solo proyecto de Firebase, muchos negocios (multi-tenant) que pagan una suscripción mensual.

**Stack:** Vite + JavaScript modular (sin framework) · Firebase Auth + Firestore · Cloudflare Pages.

## Qué incluye

- **Página pública** `tuapp.pages.dev/<negocio>`: el cliente elige servicio, profesional (o "sin preferencia"), día y hora, y reserva. Confirmación con botón de WhatsApp y archivo para el calendario.
- **Panel del dueño** `/panel`: inicio con métricas del día, agenda con estados (atendido / no vino / cancelar), recordatorio por WhatsApp en un toque, carga manual de turnos, servicios, equipo con horarios partidos, ajustes, color propio y días cerrados.
- **Panel admin** `/admin` (solo vos): alta de negocios con usuario y contraseña, +30 días, fecha de vencimiento, pausar, mensaje de cobro por WhatsApp, restablecer contraseña.
- **Suscripción aplicada en el servidor**: las reglas de Firestore rechazan reservas si el negocio está pausado o vencido. No depende de que el front se porte bien.
- **Sin dobles reservas**: cada casillero de horario es un documento con ID determinístico que solo se puede crear una vez.

## Puesta en marcha

1. **Firebase**: creá un proyecto, activá *Authentication > Email/Password* y *Firestore* (modo producción). En *Configuración > Tus apps* agregá una app web y copiá las claves.
2. **Variables**: copiá `.env.example` a `.env` y completá las claves, tu WhatsApp y el link de pago de Mercado Pago.
3. **Instalar y correr**:
   ```bash
   npm install
   npm run dev
   ```
4. **Reglas de Firestore**:
   ```bash
   npx firebase-tools login
   npx firebase-tools use --add      # elegí tu proyecto
   npm run deploy:rules
   ```
5. **Tu usuario admin**: en la consola de Firebase creá tu usuario en *Authentication > Users*, copiá su UID y, en Firestore, creá el documento `admins/<TU_UID>` (puede estar vacío, con un campo `activo: true`). Entrá por `/login` y vas a ir directo a `/admin`.
6. **Primer negocio**: desde `/admin` > *Nuevo negocio*. Dejá marcado *Cargar servicios y horarios de ejemplo* para tener una demo lista.

## Deploy en Cloudflare Pages

1. Subí el proyecto a GitHub (el `.env` está en `.gitignore`, no se sube).
2. Cloudflare Pages > *Create project* > conectá el repo.
3. Build command `npm run build` · Output directory `dist`.
4. En *Settings > Environment variables* cargá las mismas `VITE_...` del `.env`.
5. En Firebase > Authentication > Settings > *Authorized domains* agregá tu dominio `*.pages.dev` (y el propio si lo conectás).

`public/_redirects` hace que `/perez` o `/panel/agenda` funcionen al recargar la página.

## Estructura

```
src/
├── main.js                 arranque y tabla de rutas
├── config/                 firebase.js (init) · constants.js (rubros, días, defaults)
├── core/                   router.js (History API) · session.js (auth + rol)
├── services/               todo lo que habla con Firestore, una responsabilidad por archivo
│   ├── negocios.js         lectura, ajustes y estado de la suscripción
│   ├── catalogo.js         servicios y profesionales
│   ├── turnos.js           reservas, estados, casilleros ocupados
│   ├── disponibilidad.js   lógica pura de horarios libres (sin Firebase)
│   └── admin.js            alta de negocios, vencimientos
├── views/
│   ├── cliente/            reserva.js (wizard público)
│   ├── panel/              layout + inicio, agenda, servicios, equipo, ajustes
│   └── admin/              admin.js
├── components/             modal, toast, iconos
├── utils/                  dom (plantillas seguras), fechas, format, whatsapp, ics, validators…
└── styles/                 base, components, cliente, panel
```

## Modelo de datos

```
admins/{uid}                         marca de administrador (se crea a mano)
usuarios/{uid}                       { negocioId, email, rol }
negocios/{slug}                      { nombre, rubro, whatsapp, direccion, colorPrimario, config,
                                       diasCerrados, ownerUid, estado, vencimiento }
  ├── servicios/{id}                 { nombre, duracionMin, precio, activo }
  ├── profesionales/{id}             { nombre, serviciosIds, horarios, activo }
  ├── ocupados/{prof_fecha_minuto}   casilleros tomados (públicos, sin datos personales)
  └── turnos/{id}                    datos del cliente (solo los lee el dueño)
```

El slug es el ID del documento del negocio: el link es único por construcción.

## Cobro (a mano al principio)

1. Le pasás al dueño el link de suscripción de Mercado Pago.
2. Cuando paga, en `/admin` tocás **+30 días**. Eso extiende el vencimiento y reactiva la cuenta.
3. Si no paga, a los 7 días de aviso el panel le muestra el aviso y, al vencer, se bloquean las reservas.

Más adelante se puede automatizar con un webhook de Mercado Pago en un Cloudflare Worker que actualice `vencimiento`.

## Antes de vender en serio

- **Firebase App Check** (reCAPTCHA): las reservas públicas son escrituras sin login. Las reglas validan forma y suscripción, pero App Check frena bots y spam.
- **Teléfonos**: se normalizan a formato argentino para WhatsApp. Cargalos sin 0 ni 15 (ej. `3794 123456`).
- **Datos personales**: guardás nombre y teléfono de clientes. Sumá una política de privacidad simple y evitá guardar datos de salud.
- **Bloque de horarios**: cambiarlo con turnos futuros cargados puede generar solapamientos. Hacelo sin agenda futura.

## Ideas para la próxima versión

Cancelación por el cliente con link único, recordatorios automáticos, seña por Mercado Pago, estadísticas por profesional, dominio propio por negocio.
