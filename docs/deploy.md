# Despliegue en Raiola Networks

Esta guía despliega la aplicación en un VPS Linux de Raiola mediante Docker Compose. Un hosting compartido normalmente no permite ejecutar Docker ni administrar el sistema; comprueba el producto contratado antes de continuar. Raiola describe sus [planes VPS](https://raiolanetworks.com/servidores-vps/) como no administrados y con acceso root.

## Importante: no publicar el MVP abierto a Internet

El inicio de sesión actual es simulado en el frontend. El backend no autentica las peticiones a la API, por lo que cualquier persona que alcance el servidor podría leer o modificar el tablero y utilizar la integración con OpenRouter. No publiques la aplicación detrás de un dominio hasta añadir autenticación real en el backend. Para probarla mientras tanto, mantenla enlazada a `localhost` y accede mediante un túnel SSH (paso 7).

## 1. Preparar el VPS

Contrata un VPS con una distribución Linux compatible, por ejemplo Ubuntu LTS, y anota su IP pública. El VPS debe tener recursos suficientes para construir la imagen Docker, ya que el frontend se compila durante la construcción.

Conecta desde tu ordenador:

```powershell
ssh root@IP_DEL_VPS
```

Para un uso continuado, configura una clave SSH y una cuenta administrativa propia en lugar de trabajar como `root`.

## 2. Instalar Docker y Compose

En Ubuntu, sigue la [guía oficial de instalación de Docker Engine](https://docs.docker.com/engine/install/ubuntu/) e instala el complemento Docker Compose. Comprueba que están disponibles:

```bash
docker --version
docker compose version
```

## 3. Copiar el proyecto al VPS

En el servidor, clona el repositorio en `/opt/pm`:

```bash
mkdir -p /opt/pm
cd /opt/pm
git clone <URL_DEL_REPOSITORIO> .
```

Si el repositorio es privado, configura acceso SSH mediante una clave de despliegue. No incluyas tokens o credenciales en la URL de Git.

## 4. Configurar OpenRouter

El archivo `.env` está excluido del repositorio. Créalo directamente en el VPS:

```bash
nano /opt/pm/.env
```

Añade la clave de OpenRouter:

```dotenv
OPENROUTER_API_KEY=tu_clave_de_openrouter
```

Guarda el archivo y restringe su lectura:

```bash
chmod 600 /opt/pm/.env
```

No subas `.env` al repositorio ni lo incluyas en la imagen Docker.

## 5. Enlazar la aplicación solo a localhost

Edita `/opt/pm/docker-compose.yml` y cambia el bloque `ports` para que solo acepte conexiones locales:

```yaml
ports:
  - "127.0.0.1:8000:8000"
```

Esto evita exponer directamente el puerto 8000 a Internet.

## 6. Construir y arrancar

Desde `/opt/pm`:

```bash
docker compose up -d --build
docker compose ps
docker compose logs --tail=100 app
```

Comprueba la API desde el propio servidor:

```bash
curl http://127.0.0.1:8000/api/health
```

La respuesta esperada es `{"status":"ok"}`. El volumen `copilot-pm-data` definido en Compose guarda la base de datos SQLite fuera del contenedor, de modo que recrear el contenedor no borra el tablero. No uses `docker compose down -v`, porque elimina también ese volumen.

## 7. Probar mediante un túnel SSH

Desde PowerShell en tu ordenador, abre una segunda conexión SSH:

```powershell
ssh -L 8000:127.0.0.1:8000 USUARIO@IP_DEL_VPS
```

Mantén la conexión abierta y visita `http://localhost:8000` en el navegador. El usuario y la contraseña del MVP son `user` y `password`; no los consideres una protección para publicar el servicio.

## 8. Publicar con dominio después de proteger la API

Cuando el backend autentique las peticiones:

1. Crea un registro DNS tipo `A` para el dominio y apunta a la IP del VPS.
2. Instala y configura un proxy inverso, por ejemplo [Caddy](https://caddyserver.com/docs/install), para enviar el tráfico del dominio a `127.0.0.1:8000`. Con un dominio correctamente apuntado, Caddy puede gestionar HTTPS automáticamente. Ejemplo de configuración:

   ```caddyfile
   ejemplo.com {
       reverse_proxy 127.0.0.1:8000
   }
   ```

3. En el firewall del VPS y en el panel de Raiola permite únicamente SSH y el tráfico web necesario (normalmente puertos 22, 80 y 443). No abras el puerto 8000 al público.
4. Configura copias de seguridad periódicas del volumen Docker que contiene SQLite y almacénalas fuera del VPS. Comprueba ocasionalmente que puedes restaurarlas.

## Operaciones habituales

Ver estado y logs:

```bash
cd /opt/pm
docker compose ps
docker compose logs -f app
```

Actualizar el código y reconstruir:

```bash
cd /opt/pm
git pull
docker compose up -d --build
```

Parar la aplicación sin borrar los datos:

```bash
docker compose down
```
