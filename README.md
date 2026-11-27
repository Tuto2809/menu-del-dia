# Menú del día · El Hostal Talamanca

App para que el encargado cree el menú del día con el mismo diseño que el documento original, lo comparta por WhatsApp o lo imprima, y mantenga histórico y estadísticas.

**Stack:** Next.js 15 + Supabase (Postgres) + Vercel. Acceso con PIN.

## Funciones
- **Hoy**: editor del menú del día con vista previa A4 en directo. Se puede duplicar el menú anterior (o cualquier otro día) y cambiar solo lo necesario.
- **Buscador de platos** por categoría. Cada plato indica cuándo salió por última vez (primero aparecen los que hace más que no salen) y permite crear un plato nuevo directamente desde el buscador.
- **Avisos**: plato repetido en menos de N días, traducciones que faltan y alérgenos sin revisar.
- **Alérgenos**: los 14 de la UE. En el PDF van como números junto a cada plato, con una leyenda al pie.
- **Idiomas**: castellano, català, English y Deutsch. El primero es el idioma principal y los demás aparecen debajo, en pequeño. El contenido se ajusta solo para que quepa en un A4.
- **PDF / Compartir / Imprimir**: en el móvil, «Compartir» abre WhatsApp con el PDF adjunto. En el ordenador descarga el PDF y abre WhatsApp Web.
- **Histórico**: menús agrupados por mes, buscador por plato y opción «Duplicar para hoy».
- **Estadísticas**: platos más servidos, platos olvidados, porcentaje de repeticiones, menús por día de la semana y evolución del precio.

## Dos accesos
- **Administrador** (PIN 1234): toda la app — platos, histórico, estadísticas, ajustes.
- **Maître** (PIN en Ajustes → Acceso del maître): pantalla móvil `/maitre` para montar el menú 3 + 3 + 3,
  con guardado automático, «Enviar a oficinas» por WhatsApp (número en Ajustes) y PDF. No puede borrar ni editar platos,
  solo crear nuevos (quedan con alérgenos sin revisar para el administrador).

## Puesta en marcha

**Supabase: ya está hecho.** Proyecto `menu-del-dia-talamanca` (París), con las tablas, la seguridad y el menú del 5/11/2026 cargado.

**Vercel:** la configuración ya va en `.env.production`. Basta con hacer doble clic en `deploy.bat`, o ejecutar:
```
rmdir /s /q node_modules
npm install
vercel --prod
```
La primera vez, Vercel pregunta si quieres crear el proyecto: responde que sí y llámalo `menu-del-dia-talamanca`.

## Notas
- Seguridad: la app solo accede a la base de datos desde el servidor (rutas `/api`). Las políticas RLS exigen una cabecera secreta (`APP_DB_SECRET`, guardada en `private.app_secret`), así que la clave pública sola no da acceso a ningún dato.
- `.env.production` contiene secretos: no lo subas a un repositorio público.
- Tipografía: en un PC con Office se usa *Lucida Calligraphy* (la misma que el documento original). En móviles se usa *Courgette*, que es muy parecida.
- Los platos de la semilla tienen las traducciones hechas, pero los **alérgenos están sin revisar**: hay que marcarlos con cocina en «Platos».
