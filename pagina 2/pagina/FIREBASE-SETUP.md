# Configuración de Firebase para Reseñas en Tiempo Real

Las reseñas ahora se sincronizan en tiempo real usando Firebase Firestore. Sigue estos pasos para configurarlas:

## 1. Crea un proyecto en Firebase

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Haz clic en "Add project" o crea un nuevo proyecto
3. Nombra tu proyecto (ej: "universidades-colombia")
4. Selecciona crear una base de datos de Firestore

## 2. Obtén tus credenciales

1. En Firebase Console, ve a **Project Settings** (ícono de engranaje)
2. Haz clic en la pestaña **"Your apps"**
3. Si no tienes una app web, haz clic en **"</ >"** para agregar una aplicación web
4. Copia el objeto de configuración que se genera

## 3. Actualiza firebase-config.js

1. Abre el archivo `firebase-config.js` en tu editor
2. Reemplaza los valores de YOUR_* con los del paso anterior:

```javascript
const firebaseConfig = {
  apiKey: "TU_API_KEY_AQUI",
  authDomain: "tu-proyecto.firebaseapp.com",
  projectId: "tu-proyecto",
  storageBucket: "tu-proyecto.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123def456"
};
```

## 4. Configura Firestore

### Colección de Reseñas

1. Ve a **Firestore Database** en Firebase Console
2. Crea una nueva colección llamada **"reviews"**
3. Firestore creará documentos automáticamente cuando se envíen reseñas

### Estructura de Documentos

Cada reseña tendrá esta estructura:

```
{
  universityId: (number),      // ID de la universidad
  author: (string),             // Nombre del autor (desde sesión del usuario)
  role: (string),               // Rol del autor (estudiante, profesor, etc)
  rating: (number, 1-5),        // Calificación
  text: (string),               // Texto de la reseña
  createdAt: (timestamp)        // Fecha y hora automática
}
```

## 5. Reglas de Seguridad (Opcional pero recomendado)

En Firestore, ve a **Rules** y reemplaza con:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /reviews/{document=**} {
      // Cualquiera puede leer reseñas
      allow read: if true;
      // Solo usuarios autenticados pueden crear
      allow create: if request.auth != null;
      // Solo el autor puede modificar/eliminar
      allow update, delete: if request.auth.uid == resource.data.userId;
    }
  }
}
```

## 6. Características de Tiempo Real

✅ **Lo que funciona automáticamente:**
- Cuando alguien envía una reseña, aparece **instantáneamente** en la pantalla
- No necesitas recargar la página
- Múltiples usuarios ven las reseñas actuales en tiempo real
- Si cierras y abres las reseñas, se sincroniza nuevamente

**Nota:** Si Firebase no está configurado, la aplicación sigue funcionando con el backend tradicional (servidor Flask).

## 7. Testing

1. Abre la aplicación en dos navegadores
2. Envía una reseña en uno de ellos
3. Verás que aparece **automáticamente** en el otro navegador sin recargar
