# Backend en tu Cloudflare + Neon

Esta carpeta es lo que hace que el archivo de fotos y las cuentas vivan en **tus**
cuentas, sin pasar por Newly. El código es el mismo que ya funciona; sólo cambia dónde
corre y contra qué base de datos habla.

Hay dos programas (Workers) que comparten una sola base de datos (Neon):

| Worker          | Qué hace                                         | Nombre en Cloudflare |
| --------------- | ------------------------------------------------ | -------------------- |
| `misfitgang-api`  | El archivo: subir, listar y borrar fotos         | `misfitgang-api`     |
| `misfitgang-auth` | Las cuentas: registro, sesión, correo, borrar cuenta | `misfitgang-auth` |

Sus direcciones quedan así, dentro de tu subdominio:

- `https://misfitgang-api.misfitgangrs.workers.dev`
- `https://misfitgang-auth.misfitgangrs.workers.dev`

> `misfitgang.misfitgangrs.workers.dev` ya lo ocupa tu web del proyecto, así que los
> servicios van en esos dos nombres. No hay que mover ni tocar la web.

---

## Antes de empezar

Necesitas tres cosas, todas en cuentas que ya tienes:

1. Un proyecto en **Neon** (el plan gratuito alcanza de sobra).
2. **R2** activo en Cloudflare (plan gratuito: 10 GB, sin costo de salida).
3. La contraseña del archivo — la que la app te pide al subir una foto.

No escribas ninguna llave en este repositorio ni en el chat.

---

## Paso 1 · La base de datos en Neon

1. En Neon, crea un proyecto (por ejemplo `misfitgang`).
2. Abre el **SQL Editor** y ejecuta **un solo archivo**: `sql/todo-en-neon.sql`. Ya
   trae todo, en el orden correcto, y se puede correr dos veces sin romper nada.
   (`sql/api.sql` y `sql/auth.sql` siguen ahí por separado, pero ya no hacen falta:
   los dos juntos son lo mismo que este.)
3. Copia la **connection string** del panel de Neon, la que lleva `-pooler` en el
   host. Es la que va en `DATABASE_URL` y debe terminar en `?sslmode=require`.

## Paso 2 · Los tres almacenes en R2

Desde una terminal, con Wrangler ya instalado (`npx wrangler login` una sola vez):

```bash
npx wrangler r2 bucket create misfitgang-storage
npx wrangler r2 bucket create misfitgang-blobs
npx wrangler r2 bucket create misfitgang-public
```

Las fotos viven en `misfitgang-storage`; los otros dos existen porque el mismo código
resuelve los tres, así que conviene crearlos aunque hoy no se usen.

## Paso 3 · Publicar los dos Workers por primera vez

Wrangler sólo deja guardar secretos en un Worker que ya existe, así que primero se
publican vacíos: responderán la comprobación de salud y todavía no aceptarán fotos.

```bash
cd backend/api-service && npx wrangler deploy -c wrangler.cloudflare.toml
cd ../auth-service  && npx wrangler deploy -c wrangler.cloudflare.toml
```

La primera vez tarda un momento; al final imprime la dirección de cada uno. Se publican
en tus dos nombres dentro del subdominio: `misfitgang-api` y `misfitgang-auth`.

> Si una dirección responde `error code: 1042`, ese Worker todavía no está publicado con
> ese nombre: vuelve a este paso, revisa que el comando se ejecutó desde la carpeta
> correcta (`backend/api-service` y `backend/auth-service`) y que Wrangler estaba en la
> cuenta de `misfitgangrs`. El nombre sale de `name` en cada `wrangler.cloudflare.toml`;
> si lo cambias, los valores de `JWT_ISSUER` y `JWKS_URL` del paso 4 cambian igual.

## Paso 4 · Las llaves de cada Worker

Son secretos: se guardan en Cloudflare y nunca se leen desde aquí ni desde la app.
Ejecuta cada comando y pega el valor cuando lo pida. Un secreto entra en vigor en cuanto
se guarda, sin volver a publicar.

**Para `misfitgang-api`** (desde `backend/api-service`):

```bash
npx wrangler secret put DATABASE_URL -c wrangler.cloudflare.toml
npx wrangler secret put UPLOAD_PASSWORD -c wrangler.cloudflare.toml
npx wrangler secret put JWT_ISSUER -c wrangler.cloudflare.toml
npx wrangler secret put JWKS_URL -c wrangler.cloudflare.toml
```

| Secreto | Valor |
| --- | --- |
| `DATABASE_URL` | la connection string de Neon del paso 1 |
| `UPLOAD_PASSWORD` | la contraseña del archivo |
| `JWT_ISSUER` | `https://misfitgang-auth.misfitgangrs.workers.dev` |
| `JWKS_URL` | `https://misfitgang-auth.misfitgangrs.workers.dev/api/auth/jwks` |

**Para `misfitgang-auth`** (desde `backend/auth-service`):

```bash
npx wrangler secret put DATABASE_URL -c wrangler.cloudflare.toml
npx wrangler secret put BETTER_AUTH_SECRET -c wrangler.cloudflare.toml
npx wrangler secret put BETTER_AUTH_URL -c wrangler.cloudflare.toml
```

| Secreto | Valor |
| --- | --- |
| `DATABASE_URL` | la misma connection string de Neon |
| `BETTER_AUTH_SECRET` | una cadena aleatoria larga: `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | `https://misfitgang-auth.misfitgangrs.workers.dev` |

Opcionales para las cuentas:

- `NEWLY_APP_SCHEME` = `expobase` (el esquema de enlaces de la app; sin él, volver a la
  app desde el inicio de sesión en el navegador no entrega la sesión).
- `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` si quieres "Continuar con Google". En
  Google Cloud Console, la URL de redirección es
  `https://misfitgang-auth.misfitgangrs.workers.dev/api/auth/callback/google`.
- `APPLE_CLIENT_ID` y `APPLE_CLIENT_SECRET` para Apple, con la redirección
  `https://misfitgang-auth.misfitgangrs.workers.dev/api/auth/callback/apple`.
- `TRUSTED_ORIGINS` = `https://misfitgang.lovable.app` si la web del proyecto va a
  iniciar sesión contra estas cuentas.

## Paso 5 · Comprobar que responden

```bash
curl https://misfitgang-api.misfitgangrs.workers.dev/health
curl https://misfitgang-auth.misfitgangrs.workers.dev/health
```

Cada uno debe responder `{"status":"ok"}` y `{"ok":true,"service":"auth"}`.

Si prefieres que Cloudflare publique en cada push (ya tienes GitHub conectado), crea
dos **Workers Builds**, uno por carpeta (`backend/api-service` y `backend/auth-service`),
con el comando de construcción `npx wrangler deploy -c wrangler.cloudflare.toml`. Las
llaves del paso 4 se cargan igual, una vez.

## Paso 6 · Volver a subir las cinco fotos

Las fotos están en el almacén del servicio anterior, que no se copia solo. Esta
herramienta las pasa al nuevo usando el propio endpoint de subida, así que quedan con su
fila en la base y su archivo en R2 igual que si las hubieras subido desde la app:

```bash
cd backend/cloudflare/scripts
SOURCE=https://api-b3c1c7f4-07f8-47bc-aeed-83c94d212f51-dev.api.newlyapp.com \
TARGET=https://misfitgang-api.misfitgangrs.workers.dev \
ARCHIVE_PASSWORD='la contraseña del archivo' \
node restore-photos.mjs
```

El original se descarga de `SOURCE` y viaja **sin recomprimirse**, con su título,
ancho y alto. Si lo corres dos veces no duplica nada: salta las fotos que ya están por
título.

## Paso 7 · Apuntar la app y la web al servicio nuevo

Cuando el paso 6 imprima un número de fotos correcto:

- **App**: en el archivo `.env` del proyecto,
  `EXPO_PUBLIC_API_URL=https://misfitgang-api.misfitgangrs.workers.dev`, y un build
  nuevo (la dirección se graba dentro del paquete).
- **Web**: la variable de entorno `NEXT_PUBLIC_API_URL` con ese mismo valor, en el
  panel donde publiques la web.

Hasta ese momento la app sigue leyendo el servicio de pruebas, y no se rompe nada.

---

## Qué NO se migra, y por qué

- **Las fotos no viajan con el código**: por eso está el paso 5.
- **Los usuarios existentes** de las cuentas sólo hay que traerlos si ya alguien se
  registró. El servicio de pruebas se creó hace días y la app todavía no tiene pantalla
  de inicio de sesión, así que lo normal es que esté vacío; si quieres conservarlos, se
  copian aparte antes de apagar el viejo.
- **Las trazas de Newly** (Uptrace) no existen en tu cuenta. El código ya está
  preparado: sin ese dato, los Workers sirven peticiones normales y escriben su registro
  en **Workers Logs**, dentro de Cloudflare.
