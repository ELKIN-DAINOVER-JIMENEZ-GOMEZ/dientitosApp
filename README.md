# Dientitos App


## Trabajos anteriories

[02. Actividad 2 - Documento de formulación del proyecto.pdf](https://github.com/user-attachments/files/36469146/02.Actividad.2.-.Documento.de.formulacion.del.proyecto.3.pdf)

[Actividad 4 - Diseño del prototipo.pdf](https://github.com/user-attachments/files/36469180/Actividad.4.-.Diseno.del.prototipo.1.pdf)

[Actividad 6 - Entrega final del proyecto.pdf](https://github.com/user-attachments/files/36469196/Actividad.6.-.Entrega.final.del.proyecto.1.1.pdf)



## Instalación y despliegue

### Tecnologías y herramientas utilizadas

El prototipo **Dientitos App** se desarrolló en TypeScript, un lenguaje con tipado estático y soporte para programación orientada a objetos, junto con las siguientes tecnologías:

| Componente            | Tecnología                                              |
| --------------------- | ------------------------------------------------------- |
| Framework full-stack  | TanStack Start (sobre React)                            |
| Lenguaje              | TypeScript                                              |
| Estilos               | Tailwind CSS y shadcn/ui                                |
| Empaquetador          | Vite                                                    |
| Backend como servicio | Supabase (autenticación y base de datos PostgreSQL)     |
| ORM y migraciones     | Drizzle ORM                                             |
| Pruebas               | Vitest                                                  |
| Control de versiones  | Git y GitHub                                            |
| Despliegue            | Vercel                                                  |
| Editor de código      | Visual Studio Code                                      |

### Requisitos previos

Para instalar el proyecto en un equipo local se requiere:

- Node.js (versión LTS) y npm, o bien Bun, ya que el repositorio incluye `bun.lock` y `package-lock.json`.
- Git.
- Visual Studio Code (recomendado).
- Una cuenta y un proyecto creado en Supabase.

### Instalación en entorno local

#### 1. Clonar el repositorio

```bash
git clone https://github.com/ELKIN-DAINOVER-JIMENEZ-GOMEZ/dientitosApp.git
cd dientitosApp
```

#### 2. Instalar las dependencias

Se instalan las dependencias definidas en `package.json`:

```bash
npm install
```

#### 3. Configurar las variables de entorno

En la raíz del proyecto se crea un archivo `.env` con las credenciales del proyecto de Supabase:

```env
SUPABASE_PROJECT_ID="<id-del-proyecto>"
SUPABASE_URL="https://<id-del-proyecto>.supabase.co"
SUPABASE_PUBLISHABLE_KEY="<clave-publicable>"
SUPABASE_SERVICE_ROLE_KEY="<clave-de-servicio>"

VITE_SUPABASE_PROJECT_ID="<id-del-proyecto>"
VITE_SUPABASE_URL="https://<id-del-proyecto>.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="<clave-publicable>"
```

Las variables con prefijo `VITE_` quedan disponibles en el navegador (cliente). Las demás solo se usan en el servidor.

> [!WARNING]
> La clave `SERVICE_ROLE` tiene permisos administrativos y por eso **nunca** debe usarse con prefijo `VITE_` ni subirse al repositorio.

#### 4. Ejecutar el servidor de desarrollo

```bash
npm run dev
```

La aplicación queda disponible en la dirección local que indica Vite en la terminal (por defecto http://localhost:5173).
