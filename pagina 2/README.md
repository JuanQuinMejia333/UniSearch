# Universidad Finder

Esta es una aplicación estática que lista universidades de Colombia y permite enviar reseñas. Para el desarrollo local se ejecuta con un pequeño backend Flask, pero también soporta un modo completamente estático que funciona en Netlify o al abrir directamente `index.html`.

## Despliegue en Netlify

1. En Netlify, crea un nuevo sitio vinculado a este repositorio (o sube la carpeta manualmente). 
2. Indica como **directorio de publicación** la carpeta `pagina`.
3. No necesitas comando de compilación (deja el campo vacío).
4. La configuración ya incluye un archivo `netlify.toml` y `_redirects` para redirigir todas las rutas a `index.html`.

El frontend detecta automáticamente si el backend no está disponible y activa `STATIC_MODE`. En ese modo:

- Los datos se cargan desde `data.json` (se almacena en el cache de `localStorage` al primer acceso).
- La autenticación se guarda en `localStorage` y no requiere servidor.
- Las reseñas se sincronizan con Firebase (configura `firebase-config.js` con tu proyecto, o ignora si no necesitas persistencia).

Solo necesitas subir los archivos de la carpeta `pagina` a Netlify; `server.py` no se utiliza en producción. A diferencia de antes, ya no se usa `data_local.js`; puedes eliminarlo o dejarlo vacío.

## Firebase

Configura `firebase-config.js` con tu clave de proyecto para que las reseñas funcionen en tiempo real. Si no configuras Firebase, las reseñas no se guardarán, pero la aplicación seguirá funcionando en modo lectura.

---

¡Eso es todo! La aplicación debería funcionar online sin cambios adicionales.