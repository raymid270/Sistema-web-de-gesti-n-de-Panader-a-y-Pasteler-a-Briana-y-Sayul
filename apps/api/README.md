# PanGest API y CMS

## Desarrollo local en Windows con Laragon

1. Inicia MySQL 8.4 desde Laragon.
2. Desde la raíz del monorepo, ejecuta `powershell -ExecutionPolicy Bypass -File apps/api/scripts/setup-mysql.ps1`.
   El script crea las bases `pangest_cms` y `pangest_cms_shadow`, crea el usuario de aplicación con una contraseña aleatoria y escribe `apps/api/.env` (ignorado por Git). La contraseña temporal del administrador aparece una vez en la salida y también queda guardada como `ADMIN_PASSWORD` en ese archivo.
3. Ejecuta `pnpm install` y luego `pnpm --filter @pangest/api exec prisma migrate dev --name init_mysql`.
4. Carga el administrador y datos iniciales con `pnpm --filter @pangest/api prisma:seed`.
5. Inicia la web y la API con `pnpm dev`, abre `http://localhost:5173/admin` e inicia sesión con `ADMIN_EMAIL` y `ADMIN_PASSWORD` de `apps/api/.env`.

Para verificar las tablas y registros iniciales, ejecuta `powershell -ExecutionPolicy Bypass -File apps/api/scripts/verify-mysql.ps1`. `pnpm --filter @pangest/api exec prisma migrate status` confirma el estado de las migraciones.

## Docker

Define `MYSQL_ROOT_PASSWORD` y `MYSQL_APP_PASSWORD` en el entorno antes de ejecutar `docker compose -f infrastructure/docker/compose.yml up -d db`. El contenedor crea la base principal; el script de inicialización crea la base shadow requerida por Prisma Migrate. Configura `DATABASE_URL` y `SHADOW_DATABASE_URL` en `apps/api/.env` con `MYSQL_APP_PASSWORD` antes de ejecutar las migraciones.

## Datos y tablas

El esquema MySQL conserva catálogo, clientes, pedidos, líneas y pagos, y agrega cuentas administrativas, sesiones revocables, auditoría y configuración comercial. Los productos se archivan para conservar su historial de pedidos. El seed crea cuatro categorías, tres productos y el primer usuario administrador. El checkout registra el pedido y al cliente antes de abrir WhatsApp; los precios se recalculan en servidor, el inventario se descuenta al marcar el pedido como pagado y se restituye si se cancela.
