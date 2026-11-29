# Proyecto de Contenedores

Aplicación de tres servicios con Docker Compose: una API en Node.js (Express), una base de datos MySQL con volumen persistente y Nginx como proxy inverso.

**Integrantes:** 
- Harold Cajavilca Valdivia
- Cesia Sandoval Rodriguez 
- Edder Ramos Choquehuayta

## Arquitectura

```
Cliente → Nginx (puerto 8080) → API Node (puerto 3000, interno) → MySQL (volumen datos_mysql)
```

Solo Nginx es accesible desde fuera. La API y la base de datos viven en la red interna `red_interna`.

## Requisitos

- Docker Engine con el plugin Docker Compose
- Git

## Cómo ejecutarlo

1. Clonar el repositorio y entrar a la carpeta:

```bash
git clone https://github.com/CajavilcaValdiviaHarold/proyecto-contenedores.git
cd proyecto-contenedores
```

2. Crear el archivo de variables de entorno a partir del ejemplo y cambiar las contraseñas:

```bash
cp .env.example .env
```

3. Levantar los servicios:

```bash
docker compose up -d --build
```

4. Probar la API a través de Nginx:

```bash
curl http://localhost:8080/health
curl -X POST http://localhost:8080/tareas -H "Content-Type: application/json" -d '{"titulo":"Mi primera tarea"}'
curl http://localhost:8080/tareas
```

5. Apagar los servicios (los datos se conservan en el volumen):

```bash
docker compose down
```

## Demostración del volumen persistente

Crear una tarea, ejecutar `docker compose down`, volver a levantar con `docker compose up -d` y consultar `/tareas`: la tarea sigue ahí, porque los datos viven en el volumen `datos_mysql` y no dentro del contenedor.

## Conceptos demostrados

| Concepto | Dónde se ve |
|---|---|
| Dockerfile propio | `api/Dockerfile` |
| Red personalizada | `red_interna` en `docker-compose.yml` |
| Volumen persistente | `datos_mysql` en el servicio `db` |
| Variables de entorno | Archivo `.env` (modelo en `.env.example`) |
| Healthcheck | Servicio `db`; la API espera con `service_healthy` |
| Proxy inverso | Servicio `nginx` con `nginx/nginx.conf` |
| Imagen publicada | Docker Hub: `cajavilcavaldiviaharold/api-contenedores:1.0` |

## Imagen en Docker Hub

```bash
docker pull cajavilcavaldiviaharold/api-contenedores:1.0
```

## Simulación de infraestructura y escalabilidad
Este proyecto constituye una **simulación académica** de una infraestructura de mayor escala mediante contenedores orquestados con Docker Compose, separando responsabilidades en capas aisladas dentro de una red privada (`red_interna`) y conservando la información en un volumen persistente (`datos_mysql`):

- **Capa de entrada / proxy inverso (`nginx`):** Simula el punto único de acceso externo (puerto `8080`), desacoplando al cliente de los puertos y ubicaciones internas de la aplicación.
- **Capa de aplicación (`api`):** Simula el servicio de negocio en Node.js (puerto interno `3000`), empaquetado en su propia imagen y publicado en Docker Hub para facilitar despliegues reproducibles.
- **Capa de datos (`db`):** Simula una base de datos independiente y persistente (MySQL) con verificación de salud (`healthcheck`) para ordenar el arranque de los servicios dependientes.

### Múltiples instancias y extensión opcional (Kubernetes)
La configuración base levanta una instancia por servicio como simulación inicial. A partir de esta misma arquitectura, es posible simular mayor capacidad o disponibilidad incorporando **múltiples instancias/réplicas** de los servicios sin exponer directamente la base de datos al exterior, o bien extender el despliegue hacia un orquestador como **Kubernetes** (mediante manifiestos como `Deployment` y `Service`) como mejora opcional del proyecto.
