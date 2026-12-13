# Tus tres pantallas, paso a paso

Guía para hacerlo todo desde el panel del navegador, sin instalar nada y sin escribir
código. Cada paso dice **dónde** estás, **qué** pulsas y **qué** debe quedar a la vista.

---

## A · La base de datos (Neon)

Estás en **Neon → SQL Editor**. La pestaña que ves dice `Untitled` y hay texto de ejemplo.

1. **No pulses Run todavía.** Selecciona todo el texto que hay en el editor y bórralo
   (Ctrl+A y luego Suprimir, o Cmd+A y borrar en Mac).
2. Abre el archivo `backend/cloudflare/sql/todo-en-neon.sql` de tu proyecto, copia
   **todo** su contenido y pégalo en el editor.
3. Pulsa **Run** (el botón del triángulo).

Abajo debe aparecer el resultado sin ningún cuadro rojo de error. Si lo corres otra vez,
sale el mismo resultado: no duplica nada.

**Lo que acabas de crear:** dos zonas separadas en la misma base, `api` (las fotos) y
`auth` (las cuentas). Ya están todas las tablas.

4. Ahora busca la **cadena de conexión**: en el menú de la izquierda, arriba, **Dashboard**
   (o el nombre de tu proyecto) → ahí hay un botón de **Connect** / *Conexión*. Elige la
   que dice **Pooled connection** (la que lleva `-pooler` en el centro) y cópiala completa.
   Debe terminar en `?sslmode=require`. **Guárdala**, la vas a pegar dos veces más abajo.
   Es una contraseña: no la compartas ni la pegues en el chat.

---

## B · Los tres almacenes de fotos (Cloudflare → R2)

1. En Cloudflare, en el menú de la izquierda, **R2**.
2. Si es la primera vez, te va a pedir **activar R2**: acepta el plan gratuito.
3. Pulsa **Create bucket** y crea uno con el nombre exacto `misfitgang-storage`.
   Repite para `misfitgang-blobs` y `misfitgang-public`.
4. No cambies ninguna opción más; con el nombre basta.

Deben quedar los tres en la lista.

---

## C · El primer programa: el archivo de fotos

1. Vuelve a **Workers y Pages** (la pantalla de tu captura).
2. **Crear aplicación** → **Workers** → pestaña **Importar desde Git** / *Connect to Git*.
3. Elige el repositorio **MisfitGang/misfitgang**.
El panel de Cloudflare **no tiene campo de directorio raíz** en esta pantalla, así que la
carpeta va dentro de los propios comandos: los dos empiezan entrando a
`backend/api-service`. Así funcionan tanto si Cloudflare ejecuta desde la raíz del
repositorio como desde la carpeta.

4. En **Rama** elige **`dev`** (no `main`: los archivos todavía no están en `main`).
5. **compilation command**: bórralo y déjalo **vacío**.
6. **Implement command**: bórralo y escribe exactamente, en una sola línea:

   ```
   cd backend/api-service 2>/dev/null; bun install; npx wrangler deploy -c wrangler.cloudflare.toml
   ```

   (El `2>/dev/null` es para que no importe si Cloudflare ejecuta desde la raíz del
   repositorio o desde la carpeta; `bun install` instala las piezas del servicio, y
   `npx wrangler deploy` lo publica.)

7. **Preview command**: da igual lo que diga; apaga el interruptor **Enable preview
   builds**.
8. En **Advanced settings**, borra la **Route** (si tiene `/`, queda vacía).
9. Deja **Protege con Cloudflare Access** apagado, y **Variable name** / **Valor
   variable** vacíos.
10. Guarda y espera. Cuando termine, en **Workers y Pages** debe aparecer un programa
    llamado `misfitgang-api` con su dirección `misfitgang-api.misfitgangrs.workers.dev`.

Ambos comandos se probaron desde un clon limpio de la rama `dev`, y producen el paquete
del Worker con sus tres almacenes R2.

---

## D · Las llaves del archivo de fotos

Dentro de `misfitgang-api` → **Configuración** (Settings) → **Variables y secretos**
(Variables and Secrets) → **Agregar** (Add).

Cada llave entra como **Secreto** (*Secret*), nunca como texto normal. Nombre a la
izquierda, valor a la derecha:

| Nombre | Valor |
| --- | --- |
| `DATABASE_URL` | la cadena de Neon del paso A |
| `UPLOAD_PASSWORD` | la contraseña del archivo (la que pide la app para subir) |
| `JWT_ISSUER` | `https://misfitgang-auth.misfitgangrs.workers.dev` |
| `JWKS_URL` | `https://misfitgang-auth.misfitgangrs.workers.dev/api/auth/jwks` |

Las últimas dos apuntan a un programa que todavía no existe: es normal, se crea en el
paso E y en cuanto exista empiezan a funcionar.

---

## E · El segundo programa: las cuentas

Repite el paso C completo, cambiando **sólo** la carpeta dentro del Implement command:
donde dice `backend/api-service` va `backend/auth-service`. Debe quedar un programa
llamado `misfitgang-auth`, con dirección
`misfitgang-auth.misfitgangrs.workers.dev`. El comando queda así:

```
cd backend/auth-service 2>/dev/null; bun install; npx wrangler deploy -c wrangler.cloudflare.toml
```

Y en **Project Name**, `misfitgang-auth`.

Después carga sus llaves igual que en el paso D:

| Nombre | Valor |
| --- | --- |
| `DATABASE_URL` | la misma cadena de Neon |
| `BETTER_AUTH_SECRET` | una cadena larga y aleatoria (32 caracteres o más) |
| `BETTER_AUTH_URL` | `https://misfitgang-auth.misfitgangrs.workers.dev` |

---

## F · Comprobar que los dos están vivos

Abre estas dos direcciones en el navegador:

- `https://misfitgang-api.misfitgangrs.workers.dev/health`
- `https://misfitgang-auth.misfitgangrs.workers.dev/health`

Deben mostrar `{"status":"ok"}` y `{"ok":true,"service":"auth"}`. Si en su lugar sale
`error code: 1042`, el programa de ese nombre no se publicó: vuelve al paso C/E y revisa
la rama (`dev`) y el directorio raíz.

---

## G · Volver a subir las cinco fotos

Esto todavía lo hago yo: necesito que los dos programas del paso F contesten bien. Cuando
lo hagan, dímelo y yo las subo y cambio la app para que lea del archivo nuevo.

---

## Una cosa que **no** hay que tocar

En **Zero Trust → Aplicaciones** tienes `misfitgang` con la política *Cloudflare Workers
Preview URLs*. Esa protección es para la web y está bien. **No agregues ahí
`misfitgang-api` ni `misfitgang-auth`**: si los metes detrás de esa protección, la app del
teléfono no podría entrar sin un inicio de sesión que no puede hacer.
