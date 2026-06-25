Directorio de emergencia estático para Venezuela (24 junio 2026)
Qué construir: una única página web estática, sin backend ni frameworks, que liste números de teléfono, hospitales, refugios y centros de servicio verificados, optimizada para móvil y conexión deficiente, desplegable en Cloudflare.
Principio rector (no negociable): cada entrada muestra su fuente y fecha de verificación. Un dato sin verificar se marca visiblemente como tal o no se publica. La utilidad de la página depende de la confianza en los datos, no de su cantidad.
Requisitos funcionales:

Datos separados del HTML en un archivo data.json editable (yo lo voy a actualizar a mano vía commits; sin base de datos).
Cada entrada: nombre, tipo, teléfono (enlace tel: pulsable), dirección/zona, región/estado, estado operativo opcional (abierto/saturado/cerrado/desconocido), fuente, fecha de verificación.
Buscador que filtra en el cliente (sin servidor) por nombre, tipo y región.
Agrupación por tipo y filtro por región (un usuario en Carabobo no quiere ver Zulia).
Botones de llamar grandes, pensados para uso bajo estrés en móvil.

Requisitos no funcionales:

Carga en redes 2G/3G: HTML/CSS/JS mínimo, sin librerías externas, sin imágenes pesadas, sin fuentes remotas.
PWA simple con service worker: una vez cargada, funciona offline (los números siguen accesibles si cae la conexión).
Accesible: alto contraste, texto grande, navegable con una mano.
En español.
Aviso visible: información comunitaria, verificar en fuente oficial cuando sea posible; no sustituye a los canales oficiales de emergencia.

Stack: HTML + CSS + JavaScript vanilla. Sin React, sin build step. Estructura lista para git push a Cloudflare Pages.
Fuera de alcance (deliberadamente): reportes ciudadanos, mapas interactivos, login, backend, cualquier dato en tiempo real no verificable. Mantener el alcance pequeño es lo que hace que esto sea fiable y desplegable hoy.