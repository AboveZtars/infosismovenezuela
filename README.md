# Directorio de emergencia · Venezuela

Página web estática y única (sin backend, sin frameworks, sin paso de build) que
lista teléfonos de hospitales, refugios, bomberos, policía y centros de servicio
**verificados** para Venezuela. Optimizada para móvil, redes 2G/3G y uso bajo
estrés. Funciona sin conexión una vez cargada (PWA).

## Principio rector (no negociable)

> Cada entrada muestra su **fuente** y su **fecha de verificación**. Un dato sin
> verificar se marca visiblemente como **SIN VERIFICAR** o no se publica. La
> utilidad de la página depende de la confianza en los datos, no de su cantidad.

## Editar los datos

Toda la información vive en [`data.json`](./data.json). No hay base de datos: se
actualiza a mano y se publica con un commit.

### Formato de cada entrada

```json
{
  "nombre": "Hospital Central",
  "tipo": "hospital",
  "telefono": "0212-1234567",
  "direccion": "Av. Principal, Sector Centro",
  "region": "Distrito Capital",
  "estado_operativo": "abierto",
  "fuente": "Llamada confirmada / sitio oficial / etc.",
  "fecha_verificacion": "2026-06-25"
}
```

| Campo | Obligatorio | Notas |
|-------|-------------|-------|
| `nombre` | sí | Nombre del lugar o servicio. |
| `tipo` | sí | Uno de los valores en `config.tipos`. |
| `telefono` | sí | Texto libre. Para varios números usa una lista: `["...", "..."]` (se crea un botón de llamar por cada uno). El enlace `tel:` se limpia automáticamente. |
| `direccion` | recomendado | Dirección o zona. |
| `region` | sí | Uno de los valores en `config.regiones`. Usa `"Nacional"` para números que deben verse desde cualquier estado (p. ej. 171, 911). |
| `estado_operativo` | opcional | `abierto`, `saturado`, `cerrado` o `desconocido`. |
| `fuente` | sí | De dónde salió el dato (puede listar varias separadas por `;`). Usa `"PENDIENTE"` si no hay ninguna. |
| `fecha_verificacion` | sí | Fecha ISO `AAAA-MM-DD`, o `null` si no se ha verificado. |
| `verificado` | opcional | `true` = corroborado por fuente independiente; `false` = fuente comunitaria sin confirmar. Controla el badge. |
| `telefono_alt` | opcional | Lista de números alternativos de otras fuentes (p. ej. directorios que pueden estar desactualizados). Se muestran como botones "Llamar" secundarios atenuados. |
| `mapa` | opcional | URL de Google Maps para el botón "Ver en Google Maps". Si no se indica, se arma con `nombre + direccion + region`. No aparece en `"Nacional"`, números 0800 ni códigos cortos. Las entradas sin teléfono (p. ej. centros de acopio) sí muestran el botón por su dirección. |
| `nota` | opcional | Línea extra de información (p. ej. qué reciben los centros de acopio, horario). Se muestra resaltada bajo la dirección. |

El tipo `acopio` (centros de acopio / donación) suele no tener teléfono: se
muestra con su dirección y el botón "Ver en Google Maps".

**Tres estados de confianza** (badge en cada tarjeta):
- 🟢 **Verificado** — `verificado: true`. Corroborado en una fuente independiente u oficial.
- 🟡 **Fuente comunitaria** — `verificado: false` con `fuente`. Viene de una fuente comunitaria reciente (p. ej. un tweet) pero nadie lo confirmó por llamada. No implica que esté mal.
- 🔴 **Sin verificar** — sin `fuente` (o `"PENDIENTE"`). Origen desconocido.

Para subir una entrada a 🟢 **Verificado**: confirma el número en una fuente
independiente (idealmente por llamada), pon `verificado: true`, rellena `fuente`
con esa fuente y `fecha_verificacion`.

### Páginas de ayuda (recursos)

La clave opcional `recursos` en `data.json` es una lista de sitios externos que
se muestran en la sección "Páginas de ayuda" (enlaces grandes). Cada uno:
`{ "nombre": "...", "url": "https://...", "descripcion": "..." }`.

### Tipos y regiones

Los menús de filtro se construyen desde `config.tipos` y `config.regiones` en
`data.json`. Edita esas listas para añadir o quitar opciones.

## Probar localmente

El `fetch` de `data.json` y el service worker necesitan servirse por HTTP (no
funcionan sobre `file://`). Levanta un servidor estático:

```bash
python3 -m http.server 8000
# luego abre http://localhost:8000
```

Recomendado: DevTools en modo móvil con throttling "Slow 3G". En la pestaña
**Application** verás el service worker y el manifest; activa **Offline** y
recarga para comprobar que la página y los números siguen disponibles.

## Desplegar en Cloudflare Pages

1. Sube este repositorio a GitHub/GitLab.
2. En Cloudflare → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Selecciona el repo. Configuración del build:
   - **Framework preset:** None
   - **Build command:** *(vacío)*
   - **Build output directory:** `/` (la raíz)
4. **Save and Deploy**.

Para actualizar el directorio: edita `data.json`, haz commit y `git push`.
Cloudflare redepliega automáticamente.

> Al cambiar archivos del shell (`index.html`, `styles.css`, `app.js`), sube
> `CACHE_VERSION` en [`sw.js`](./sw.js) para invalidar la caché de los usuarios.

## Estructura

```
index.html            Estructura y aviso comunitario
styles.css            Estilos (alto contraste, móvil primero)
app.js                Carga de datos, búsqueda y filtros en cliente
data.json             Los datos (lo único que editas a diario)
sw.js                 Service worker (offline)
manifest.webmanifest  Metadatos PWA
icon.svg              Icono de la app
_headers              Cabeceras de caché de Cloudflare Pages
```

## Fuera de alcance (a propósito)

Reportes ciudadanos, mapas interactivos, login, backend y datos en tiempo real no
verificables. Mantener el alcance pequeño es lo que hace que esto sea fiable y
desplegable hoy.
