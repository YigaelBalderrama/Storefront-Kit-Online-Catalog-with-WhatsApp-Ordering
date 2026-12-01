# OnlineStore

## Catálogo

La ruta `/catalogo` es pública y de carga diferida: cualquier visitante puede explorar los productos sin iniciar sesión.
Cada tarjeta muestra la imagen del producto, nombre, descripción, precio y stock, incluyendo productos agotados.
Los productos heredados de demostración en `src/app/features/catalog/data/products.ts` permanecen aislados detrás del servicio `Catalog` y no se muestran en las tres secciones actuales. Importa el inventario de los juegos desde administración.
Los precios usan unidades monetarias en bolivianos; moneda y locale se configuran en `src/app/core/config/store.config.ts`.
Los textos de interfaz en español se centralizan en `src/app/features/catalog/catalog.copy.ts`.
La cuadrícula se adapta al contenedor sin media queries. El catálogo contempla carga, error con reintento y lista vacía.

El catálogo muestra 3 productos por página por defecto. Las opciones de `catalog.config.ts` se limitan al total de productos, sin duplicados; con seis productos se ofrecen 3 y 6.
El selector aparece encima de las tarjetas y la navegación inferior solo se muestra cuando hay más de una página.
La barra superior compartida ofrece acceso al carrito con `mat-icon` y el contador de unidades en su tooltip. Cada opción marca la sección activa en rojo y con `aria-current`, incluidos los filtros de URL y las rutas internas. Catálogo permanece visible para visitantes. La marca se muestra en todas las rutas, con su nombre rojo y el logo transparente `public/images/dracarys-logo.png`, extraído del PNG de mayor resolución del favicon. Los títulos principales de las páginas usan el mismo rojo.

Las acciones usan iconos de fuente de Angular Material (`mat-icon`) con tooltips y etiquetas accesibles. La fuente Material Icons se carga desde Google Fonts en `src/index.html` y requiere conexión. No se usan SVG dentro de los botones.
Las secciones iniciales son Yu-Gi-Oh!, MTG y Pokémon, incluso cuando están vacías. El Excel puede agregar nuevas secciones al aplicar la reposición. Se guardan en el inventario y aparecen en los filtros después de recargar. Se conserva el nombre ya registrado al encontrar variantes equivalentes, sin distinguir mayúsculas, tildes, espacios o puntuación. Se reconocen los alias de los tres juegos y los sufijos TCG, Card Game y Trading Card Game: Pokemon TCG se agrupa con Pokémon; si la sección existente se llama Pokemon TCG, conserva ese nombre. Para secciones nuevas repetidas en un archivo, gana la primera grafía. Los nombres de variantes distintas, como Pokémon Japan, no se fusionan. Los productos antiguos de otras categorías se conservan en el inventario, pero dejan de aparecer en el catálogo; se pueden reclasificar importando su nombre, cantidad `0`, precio y nueva sección. Las categorías e imágenes guardadas como Magic the Gathering y Pokemon TCG se restauran como MTG y Pokémon sin perder stock. Las secciones se muestran a la izquierda del catálogo y se adaptan al espacio disponible. Por defecto se muestran todas. El panel se puede contraer y su preferencia se conserva.
Las casillas permiten seleccionar varias categorías simultáneamente. «Todas las secciones» permite marcarlas o desmarcarlas juntas y muestra un estado intermedio si solo algunas están seleccionadas.
El filtro se comparte repitiendo `seccion` (por ejemplo, `/catalogo?seccion=mtg&seccion=pokemon`), vuelve a la primera página al cambiar y ajusta la paginación a los resultados. Sin parámetro se muestran todas; `seccion=` conserva una selección vacía.
La página y el tamaño se comparten en la URL (`/catalogo?pagina=2&cantidad=3`). Los parámetros inválidos usan valores seguros.

## Administración e importación de inventario

Abre `/admin` o usa el icono de inventario de la cabecera después de iniciar sesión con `admin@example.com` y `Admin123!`. El catálogo `/catalogo` está disponible sin cuenta; el administrador requiere una sesión con el rol `admin`.

1. Descarga la plantilla `.xlsx` desde el módulo y completa su primera hoja.
2. Incluye las columnas `nombre del producto`, `cantidad`, `precio` y `seccion`, una sola vez cada una y en cualquier orden. La plantilla incluye una lista desplegable para `Yu-Gi-Oh!`, `MTG` y `Pokémon`; también se acepta el encabezado `sección`. Esta columna determina la sección del catálogo, incluso al reponer un producto existente. La columna y el valor de cada fila son obligatorios. Se aceptan los alias `yugioh`, `mtg`, `pokemon`, `Magic the Gathering` y `Pokemon TCG`. Puedes escribir nuevas secciones, incluida Gundam; el desplegable de Excel solo ofrece sugerencias y permite otros valores de texto. La vista previa muestra el nombre resuelto sin crear secciones hasta aplicar. Se rechazan valores vacíos, no textuales o sin letras ni números. Puedes añadir otras columnas, que se ignoran.
3. Selecciona el archivo y revisa la vista previa; todavía no se modifica el inventario.
4. Pulsa **Buscar imágenes** para productos sellados. Usa nombres completos en inglés con la expansión o su código, por ejemplo `Surging Sparks Booster Box` y sección `Pokémon`. Revisa la imagen propuesta y la presentación; puedes elegir otra sugerencia o conservar la imagen anterior.
5. Pulsa **Aplicar reposición**. Se suma la cantidad al stock existente y se reemplaza el precio con el del archivo. Por ejemplo, 8 unidades existentes más 5 del Excel dan 13 unidades.

Los nombres se comparan sin distinguir mayúsculas, espacios repetidos ni variantes Unicode equivalentes; los acentos sí se conservan. Los nombres nuevos crean productos con identificador estable y etiqueta «Nuevo». Los productos existentes conservan su imagen si no se elige una sugerencia. La sección del Excel tiene prioridad sobre la sección de la imagen. Cantidades y precios siempre proceden del Excel.

### Imágenes de productos sellados

La búsqueda usa [Open TCG API de TCGTracking](https://openapi.tcgtracking.com/), sin backend ni clave. Consulta únicamente los endpoints `/sealed` de Yu-Gi-Oh!, MTG y Pokémon, incluso cuando sus secciones usan un alias. Las secciones nuevas sin proveedor de imágenes configurado se importan normalmente y conservan la imagen actual o la genérica; no se consultan otros juegos por error. Primero identifica la expansión por nombre o código y después ordena hasta tres sugerencias por similitud del nombre. No consulta cartas individuales ni asigna imágenes aleatorias. Se propone la coincidencia más cercana para revisar antes de aplicar: el nombre por sí solo no garantiza idioma, edición o presentación exactos. Sin coincidencia se conserva la imagen existente o se muestra la genérica.

Las peticiones descargan datos públicos de expansiones; los nombres del inventario se comparan localmente y no se envían precios, stock ni credenciales. Se reutilizan respuestas en la sesión y la caché HTTP del proveedor. Endpoints, juegos, límites y tiempo de espera están en `core/config/product-images.config.ts`. Un error ofrece reintento o importación sin imagen; cambiar o descartar el archivo cancela la consulta. Las imágenes se validan contra el CDN del proveedor antes de persistirlas y tienen respaldo local si no cargan. La ficha enlaza al producto en TCGplayer sin enlaces de afiliación. Las imágenes importadas anteriormente desde Scryfall siguen funcionando.

Para completar imágenes de productos ya importados, sube sus nombres con cantidad `0`, el precio que quieras conservar y la sección correspondiente, busca imágenes y aplica la reposición. Esto no aumenta el stock. La imagen seleccionada se guarda junto al inventario local y se muestra en el catálogo después de recargar.

Las cantidades deben ser enteros desde cero. Los precios están en bolivianos, admiten cero y hasta dos decimales. Se admiten celdas numéricas y texto con punto o coma decimal, sin separadores de miles. Una cantidad cero permite actualizar solo el precio. Convierte las fórmulas a valores antes de importar. Se lee únicamente la primera hoja; los archivos `.xls` y protegidos con contraseña no se admiten. Límites: 5 MB y 1.000 filas de datos.

Los errores indican la fila y bloquean todo el archivo. Los nombres repetidos también se rechazan. Al completar la importación se descarta la selección para impedir que otro clic repita la reposición; seleccionar deliberadamente el mismo archivo otra vez vuelve a sumar sus cantidades. Si guardar falla, se conserva la vista previa y no cambia el inventario.

El interruptor **Mostrar precios al público** guarda inmediatamente una opción global. Al desactivarlo, el catálogo muestra «Precio a consultar» y el carrito oculta precios, subtotales y total. El administrador sigue viendo los precios del Excel en la vista previa. Las cantidades del carrito y los totales se recalculan al actualizar productos.

### Alcance de la demostración

El inventario y la visibilidad se guardan en `localStorage` con la clave `online-store.inventory.v1`. Se validan antes de restaurarse y se sincronizan entre pestañas del mismo navegador y origen. Si otra pestaña modifica el inventario antes de guardar, se exige revisar la vista previa actualizada. Cuando los datos guardados son inválidos, se muestran los productos iniciales y una advertencia en administración. Si el almacenamiento no permite escribir, se informa del error y no se aplican cambios.

Esta persistencia no comparte productos entre navegadores, dispositivos o visitantes. El rol del JWT y la ocultación de precios son controles de interfaz de una demostración: los precios siguen en los datos locales. Para una tienda compartida hace falta un backend con inventario persistente, validación de permisos en el servidor y respuestas públicas que excluyan los precios cuando estén ocultos. Desactivar `useMockBackend` solo cambia la autenticación; no conecta automáticamente el inventario a una API.

La lectura de Excel usa [read-excel-file](https://github.com/catamphetamine/read-excel-file), cargado bajo demanda. Las reglas de importación están en `features/admin`; el estado y las operaciones del inventario pertenecen a `features/catalog`.

## Eventos

El icono de calendario (`mat-icon` con `event`) abre `/eventos` para visitantes y usuarios. Solo una cuenta con rol `admin` ve **Crear evento**; `/eventos/crear` y la operación de creación también validan ese permiso. Si la sesión vence antes de guardar, el formulario conserva los datos y muestra el error.

El formulario alinea nombre, días y hora en una cuadrícula que se adapta al contenedor. **Días** permite seleccionar varios días de lunes a domingo. **Hora** es obligatoria, usa formato de 24 horas y se aplica a todos los días elegidos en la zona `America/La_Paz`, configurada en `store.config.ts`. **Formato** es obligatorio y permite clasificar el evento para los filtros. Los días se almacenan como una lista tipada, y cada evento nuevo recibe un identificador único independiente de su nombre. Sin días seleccionados aparece «Fecha sin confirmar».

La agenda ordena por la próxima realización, no por la fecha de creación. Muestra primero **Eventos de hoy**, luego **Próximos eventos** y finalmente los que tienen el día por confirmar. Los eventos se repiten semanalmente: una vez transcurrido el minuto de inicio, se busca el siguiente día seleccionado, incluso si corresponde a la próxima semana. Los eventos existentes sin hora conservan «Hora por confirmar» y se colocan después de los horarios conocidos de ese día. La agenda se actualiza cada minuto y al volver a la pestaña.

Los filtros se combinan y se comparten mediante `dia` y `formato`, por ejemplo `/eventos?dia=friday&formato=duel`. `dia=today` muestra únicamente las próximas realizaciones de hoy; `dia` también admite los nombres de los días en inglés. Sin parámetros se muestran todos. Los valores desconocidos usan la opción «Todos» y **Limpiar filtros** elimina ambas selecciones. Los mismos filtros se aplican a los eventos especiales.

Los eventos creados se conservan durante la sesión de la aplicación. Esta sigue siendo una demostración local: los permisos deben validarse también en el servidor al conectar un backend.

## Carrito

La ruta `/carrito` permite aumentar o reducir cantidades, eliminar productos y vaciar el carrito. El enlace del catálogo muestra el número total de unidades.
Cada unidad añadida descuenta una unidad de la disponibilidad mostrada. Quitar unidades las devuelve al catálogo; nunca se permite superar el stock.
Los subtotales y el total se derivan del mismo estado. Los productos agotados no se pueden añadir.
El carrito se guarda en `localStorage` con la clave `online-store.cart.v1`; solo se restauran cantidades enteras positivas de productos existentes, limitadas al stock actual.
Si el almacenamiento no está disponible, el carrito funciona durante la sesión. Este es un carrito de demostración local: no reserva inventario en un servidor ni procesa pagos.

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.1.7.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

No end-to-end runner is configured in this project yet. The installed Playwright agent skill provides browser testing guidance; it does not install a project test suite.

## Code quality

Install the locked dependencies with `npm ci`.

The `prepare` script automatically activates the Husky Git hooks when installing dependencies. Before each commit, `.husky/pre-commit` runs `npm run lint` followed by `npm run format:check` across the project. Either failure blocks the commit. Fix reported issues with `npm run lint:fix` and `npm run format`, review and stage the changes, then retry the commit. To reactivate hooks in an existing checkout, run `npm run prepare`.

| Command                | Purpose                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------------------- |
| `npm run lint`         | Check TypeScript and Angular templates, including accessibility rules; warnings fail the check. |
| `npm run lint:fix`     | Apply available ESLint fixes.                                                                   |
| `npm run format`       | Format source and configuration files with Prettier.                                            |
| `npm run format:check` | Check formatting without modifying files.                                                       |
| `npm run test:ci`      | Run the existing Angular/Vitest unit tests once.                                                |
| `npm run check`        | Run formatting, lint, unit tests, and the production build.                                     |

ESLint uses flat configuration in `eslint.config.mjs`, with Angular 22, TypeScript, and template accessibility recommendations. `eslint-config-prettier` disables conflicting formatting rules. Prettier owns formatting, uses the Angular HTML parser, and normalizes line endings to LF. Generated output, dependencies, lockfiles, and agent instructions are excluded from formatting.

VS Code recommends the Angular Language Service, ESLint, and Prettier extensions. Workspace settings enable formatting and ESLint fixes on explicit save.

## Agent skills

The following skills are installed in this repository under `.agents/skills/` and become available on the next turn:

- [angular-developer](https://github.com/angular/skills/tree/main/angular-developer): official Angular guidance, including unit testing, HTTP testing, routing tests, and end-to-end testing.
- [angular-material](https://github.com/angular-sanctuary/angular-agent-skills/tree/main/skills/angular-material): Material theming, components, CDK, and component harnesses. Its reference baseline is Angular Material 21; verify APIs against Angular 22 before use.
- [playwright](https://github.com/openai/skills/tree/main/skills/.curated/playwright): browser automation and interaction testing.

Skills are included with the project, not as npm dependencies. Each directory contains its `SKILL.md` and supporting resources. Repository instructions take precedence over their examples, including typed reactive forms, default Angular 22 change detection, and layouts without media queries.

## Contactos

`/contactos` es pública y tiene acceso desde el navbar con y sin sesión. Incluye dirección, mapa, teléfono, redes sociales y horario por día. Los datos iniciales proceden de [Contactos de Dracarys](https://dracarysbo.my.canva.site/contactos) y del horario publicado en [Inicio](https://dracarysbo.my.canva.site/), consultados el 1 de diciembre de 2026: martes a domingo, de 14:30 a 22:00 (Bolivia). El enlace de WhatsApp incorpora el código de país del teléfono publicado.

Un administrador puede usar **Editar contactos** para abrir `/contactos/editar`, cambiar los datos y marcar días cerrados. Los enlaces vacíos se ocultan. Los horarios abiertos requieren cierre posterior a apertura dentro del mismo día. Los errores de validación, permisos o almacenamiento conservan los datos del formulario; los conflictos con otra pestaña requieren recargar explícitamente los datos guardados.

La demo conserva los cambios en `localStorage` (`store-contacts-v1`), valida los datos restaurados y sincroniza pestañas del mismo navegador. No publica los cambios a otros dispositivos. Para uso compartido, sustituir el servicio de contactos por una API y comprobar el rol administrador en el servidor. La fuente local de logos Font Awesome Free 6.7.2 está en `public/fonts/social/`, junto con su licencia; se usa con `mat-icon`, sin SVG para estos logos.

Las vistas usan Grid intrínseco y Flexbox con salto de línea. El navbar fluye con la página para no cubrir controles en ventanas bajas o con texto ampliado. El panel de categorías se pliega sin animación ni consultas de medios.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Authentication demo

Run `npm start` and open `/login`. Use `admin@example.com` with password `Admin123!`.
The catalog is public. `/carrito` and `/profile` require a session; `/admin` additionally requires the `admin` role.
The root and unknown routes redirect to `/catalogo`; `/profile` shows session details. Login without a return URL also opens the catalog.
Opening a protected URL while signed out preserves its path and query in `returnUrl`.
Open the account icon to the right of the cart for the dropdown menu. The account entry opens `/profile`; sign out clears the session. Reloading restores a valid token.

The new authentication pages use Signal Forms, explicit OnPush, and external SCSS as requested for this feature. Existing storefront components keep their conventions.
The mock uses one fixed demo JWT with `role: "admin"`, expiring in 2100, and delays both success and failure responses. If a session was saved before roles were introduced, sign out and sign in again.
`AuthService` validates token structure and expiry, clears expired sessions, and tolerates unavailable storage.
The interceptor sends credentials only to the configured API, excluding login, and signs out on API 401 responses.

Configuration lives in `src/app/core/config/app-config.ts` and is provided from `src/app/app.config.ts`.
To connect a real backend, set `useMockBackend` to `false` and adjust `apiBaseUrl` there.
The backend must implement `POST /auth/login` accepting `{ email, password }` and returning `{ accessToken }` with the documented user claims, including `role: "admin"` for administrators.
This demo only decodes JWTs; it does not verify signatures or secure server resources. Production authorization must be enforced by the backend. Prefer httpOnly cookies in production, adapting the transport and session restoration accordingly.

Run `npm run check` for formatting, lint, unit tests, and the production build.

The login uses a centered Material card with a brand accent. The password visibility button supports keyboard access and an accessible label. Disabled login buttons show a not-allowed cursor. Authentication component styles use SCSS.
