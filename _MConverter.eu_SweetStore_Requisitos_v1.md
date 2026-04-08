**DOCUMENTO DE REQUISITOS**

Sistema de Administración para Tienda de Dulces y Bebidas

*SweetStore Manager --- Módulo 1: Inventario y Ventas*

Versión 1.0 \| Marzo 2026

Plataforma: Next.js + Neon PostgreSQL + Vercel

# 1. Introducción y Alcance del Proyecto {#introducción-y-alcance-del-proyecto}

Este documento define los requisitos funcionales y no funcionales para el Módulo 1 del Sistema de Administración SweetStore Manager, una plataforma web modular diseñada para la gestión eficiente de una tienda pequeña de dulces y bebidas.

## 1.1 Objetivo General {#objetivo-general}

Desarrollar un sistema web de administración que permita al dueño o encargado de la tienda controlar el inventario, registrar ventas diarias, gestionar precios con márgenes de ganancia por segmento de producto, y generar reportes de análisis de negocio.

## 1.2 Objetivos Específicos {#objetivos-específicos}

- Digitalizar el control de inventario de productos por categoría y segmento

- Registrar ventas diarias de forma rápida e intuitiva

- Automatizar el cálculo de precios de venta según márgenes configurables por segmento

- Identificar productos con mejor margen, mayor rotación y bajo movimiento

- Generar listas de precios exportables para impresión o consulta

- Garantizar seguridad de acceso mediante autenticación con Google

## 1.3 Usuarios del Sistema {#usuarios-del-sistema}

- Propietario / Administrador: acceso total al sistema

- Encargado de tienda: acceso a ventas e inventario, sin configuración de márgenes

# 2. Módulos del Sistema {#módulos-del-sistema}

El sistema está compuesto por los siguientes módulos para la Versión 1.0:

|                    |                                                                                                   |               |
|--------------------|---------------------------------------------------------------------------------------------------|---------------|
| **Módulo**         | **Descripción**                                                                                   | **Prioridad** |
| Autenticación      | Login con Google OAuth 2.0, gestión de sesiones, control de acceso por roles                      | Alta          |
| Inventario         | Catálogo de productos, control de stock, segmentación por categorías, alertas de bajo stock       | Alta          |
| Ventas Diarias     | Registro de ventas, carrito de compras, historial de transacciones, corte de caja                 | Alta          |
| Precios y Márgenes | Configuración de márgenes por segmento, precio sugerido automático, lista de precios exportable   | Alta          |
| Reportes           | Productos más vendidos, margen por producto/categoría, rotación de inventario, ventas por período | Alta          |

# 3. Módulo de Autenticación {#módulo-de-autenticación}

## 3.1 Descripción {#descripción}

El sistema utilizará Google OAuth 2.0 como único método de autenticación, implementado mediante NextAuth.js. Esto elimina la necesidad de gestionar contraseñas propias y aprovecha la infraestructura de seguridad de Google.

## 3.2 Requisitos Funcionales {#requisitos-funcionales}

- El sistema deberá permitir el inicio de sesión exclusivamente con cuentas de Google

- El acceso estará restringido a correos específicos aprobados por el administrador

- Las sesiones deberán tener un tiempo de expiración configurable (default: 24 horas)

- El sistema debe diferenciar entre roles: Administrador y Encargado

- Todo acceso no autorizado deberá redirigir a la página de login

## 3.3 Requisitos Técnicos {#requisitos-técnicos}

- Implementación con NextAuth.js v5 (Auth.js)

- Almacenamiento de sesión en cookies seguras (httpOnly, SameSite)

- Variables de entorno: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, NEXTAUTH_SECRET

- Protección de rutas mediante middleware de Next.js

# 4. Módulo de Inventario {#módulo-de-inventario}

## 4.1 Gestión de Productos {#gestión-de-productos}

Cada producto en el catálogo contendrá la siguiente información:

- Nombre del producto

- Código SKU o código de barras (opcional)

- Categoría / Segmento (Dulces Sueltos, Chocolates, Galletas, Refrescos, Botanas, Snacks)

- Precio de costo (precio al que se compra el producto)

- Precio de venta (calculado automáticamente o ingresado manualmente)

- Stock actual (cantidad en inventario)

- Stock mínimo (para alertas de reabastecimiento)

- Unidad de medida (pieza, litro, gramo, caja)

- Proveedor (campo opcional para referencia)

- Estado: activo / inactivo

## 4.2 Control de Stock {#control-de-stock}

- Registro de entradas de mercadería (compras)

- Descuento automático de stock al registrar una venta

- Ajustes manuales de inventario (mermas, productos dañados, inventario físico)

- Historial de movimientos por producto (entradas, salidas, ajustes)

- Alerta visual cuando el stock llega al nivel mínimo configurado

## 4.3 Categorías y Segmentos {#categorías-y-segmentos}

Los productos se clasificarán por segmentos para facilitar la gestión de márgenes y análisis:

|                     |                                          |                     |
|---------------------|------------------------------------------|---------------------|
| **Segmento**        | **Ejemplos de Productos**                | **Margen Sugerido** |
| Dulces Sueltos      | Gomitas, paletas, caramelos, chicles     | 60% - 80%           |
| Chocolates          | Snickers, Hershey\'s, Kinder, Ferrero    | 30% - 50%           |
| Galletas            | Oreo, Marías, Chokis, Surtido Rico       | 35% - 55%           |
| Refrescos / Bebidas | Coca-Cola, agua, jugos, energéticas      | 25% - 40%           |
| Botanas y Frituras  | Sabritas, Ruffles, palomitas, cacahuates | 40% - 60%           |
| Snacks Empacados    | Granolas, barras de cereal, nueces       | 45% - 65%           |

Los márgenes son configurables por el administrador. Los rangos indicados son sugerencias iniciales.

# 5. Módulo de Precios y Márgenes {#módulo-de-precios-y-márgenes}

## 5.1 Cálculo Automático de Precios {#cálculo-automático-de-precios}

Al registrar o editar un producto, el sistema calculará automáticamente el precio de venta sugerido con base en:

**Precio de Venta = Costo ÷ (1 − Margen%)**

Ejemplo: Producto con costo \$10 MXN en segmento Chocolates (margen 40%)

*Precio sugerido = \$10 ÷ (1 - 0.40) = \$16.67 MXN*

## 5.2 Generación de Lista de Precios {#generación-de-lista-de-precios}

- El administrador podrá generar una lista de precios de todos los productos activos

- La lista mostrará: nombre del producto, categoría, precio de venta, y margen aplicado

- La lista podrá exportarse como PDF para impresión física en la tienda

- Deberá poder filtrarse por segmento o mostrar todos los productos

- Cada lista generada queda registrada con fecha para historial

## 5.3 Configuración de Márgenes {#configuración-de-márgenes}

- Los márgenes se configuran por segmento desde el panel de administración

- Al modificar el margen de un segmento, el sistema actualizará el precio sugerido de todos los productos de ese segmento

- El vendedor puede sobrescribir el precio sugerido manualmente por producto

- El sistema guardará si el precio fue automático o manual para trazabilidad

# 6. Módulo de Ventas Diarias {#módulo-de-ventas-diarias}

## 6.1 Registro de Ventas {#registro-de-ventas}

- Interfaz rápida tipo punto de venta (POS) optimizada para uso en tablet o computadora

- Búsqueda de productos por nombre, SKU o código de barras

- Selección de cantidad por producto

- Cálculo automático del total de la venta

- Registro del método de pago: efectivo, tarjeta, transferencia

- Opción para agregar nota a la venta (p. ej. pedido especial)

- Confirmación de venta y descuento automático del inventario

## 6.2 Historial de Transacciones {#historial-de-transacciones}

- Lista de todas las ventas del día con posibilidad de filtrar por fecha

- Detalle de cada venta: productos vendidos, cantidades, precios y total

- Posibilidad de cancelar una venta (con registro de motivo) si el rol es Administrador

- Exportación del historial a PDF o CSV

## 6.3 Corte de Caja {#corte-de-caja}

- Resumen diario: total de ventas, número de transacciones, métodos de pago

- Comparativa de ventas vs. día anterior

- El corte puede realizarse en cualquier momento del día

# 7. Módulo de Reportes y Análisis {#módulo-de-reportes-y-análisis}

## 7.1 Reporte de Productos con Mejor Margen {#reporte-de-productos-con-mejor-margen}

- Listado de productos ordenados de mayor a menor margen de ganancia

- Filtrable por categoría y por período de tiempo

- Gráfica de barras con los top 10 productos por margen

- Indicador del margen promedio de la tienda

## 7.2 Reporte de Productos Más Vendidos {#reporte-de-productos-más-vendidos}

- Top 10 / Top 20 productos por unidades vendidas en el período seleccionado

- Top productos por ingreso generado (precio de venta x unidades)

- Comparativa entre períodos: semana actual vs. semana anterior

- Gráfica de dona mostrando distribución de ventas por segmento

## 7.3 Reporte de Rotación de Inventario {#reporte-de-rotación-de-inventario}

- Identificación de productos con baja o nula rotación en los últimos 7, 15 o 30 días

- Cálculo de días de inventario por producto: stock_actual / promedio_ventas_diarias

- Semaforización: verde (rotación normal), amarillo (baja rotación), rojo (sin movimiento)

- Alerta de productos con stock alto y ventas bajas (sobrestock)

## 7.4 Reporte de Ventas por Período {#reporte-de-ventas-por-período}

- Gráfica de línea con ventas diarias del mes

- Resumen semanal: total por día de la semana (para identificar días pico)

- Desglose de ventas por segmento de producto

- Comparativa mensual: mes actual vs. mes anterior

# 8. Modelo de Base de Datos (Neon PostgreSQL) {#modelo-de-base-de-datos-neon-postgresql}

La base de datos se hospedará en Neon (PostgreSQL serverless) y se gestionará con Prisma ORM. A continuación se describen las tablas principales:

|                 |                                                                                                         |
|-----------------|---------------------------------------------------------------------------------------------------------|
| **Tabla**       | **Campos Principales**                                                                                  |
| users           | id, name, email, google_id, role, created_at                                                            |
| categories      | id, name, slug, margin_percentage, description                                                          |
| products        | id, name, sku, barcode, category_id, cost_price, selling_price, stock_quantity, min_stock, unit, active |
| sales           | id, user_id, total_amount, payment_method, notes, created_at                                            |
| sale_items      | id, sale_id, product_id, quantity, unit_price, cost_price, margin                                       |
| stock_movements | id, product_id, type (IN/OUT/ADJUSTMENT), quantity, reason, user_id, created_at                         |
| price_lists     | id, name, generated_by, created_at, is_active                                                           |

## 8.1 Consideraciones de Neon {#consideraciones-de-neon}

- Usar el driver @neondatabase/serverless para conexiones desde Vercel Edge Functions

- Configurar connection pooling para evitar límite de conexiones en funciones serverless

- Las credenciales se manejarán mediante variables de entorno en Vercel

- Implementar migraciones con prisma migrate para versionado del esquema

# 9. Stack Tecnológico {#stack-tecnológico}

|                   |                            |                                                            |
|-------------------|----------------------------|------------------------------------------------------------|
| **Capa**          | **Tecnología**             | **Justificación**                                          |
| Frontend          | Next.js 16­ (App Router)    | Soporte nativo para Vercel, SSR, RSC, rutas API integradas |
| UI                | Tailwind CSS + shadcn/ui   | Componentes accesibles, diseño responsivo rápido           |
| Autenticación     | NextAuth.js (Google OAuth) | Integración nativa con Next.js, soporte OAuth 2.0          |
| Base de Datos     | PostgreSQL en Neon         | Serverless, conexiones HTTP, compatible con Vercel         |
| ORM               | Prisma                     | Type-safe, migraciones automáticas, compatible con Neon    |
| Deploy            | Vercel                     | CI/CD automático, variables de entorno, edge functions     |
| Reportes/Gráficas | Recharts                   | Librería React nativa, gráficas interactivas               |

## 9.1 Variables de Entorno Requeridas {#variables-de-entorno-requeridas}

- DATABASE_URL --- Cadena de conexión de Neon PostgreSQL

- DIRECT_URL --- URL directa de Neon para migraciones de Prisma

- GOOGLE_CLIENT_ID --- ID de cliente de Google Cloud Console

- GOOGLE_CLIENT_SECRET --- Secreto de cliente de Google

- NEXTAUTH_SECRET --- Secreto para encriptación de sesiones

- NEXTAUTH_URL --- URL pública del proyecto en Vercel

# 10. Requisitos No Funcionales {#requisitos-no-funcionales}

## 10.1 Rendimiento {#rendimiento}

- Tiempo de carga inicial del dashboard: menos de 2 segundos

- Registro de venta: menos de 500ms de respuesta

- Generación de reportes: menos de 3 segundos para períodos de hasta 90 días

## 10.2 Usabilidad {#usabilidad}

- Diseño responsivo: funcional en desktop, tablet y móvil

- Interfaz en español (es-MX)

- Flujo de venta completable en menos de 5 clics

- Notificaciones visuales para errores, confirmaciones y alertas de stock

## 10.3 Seguridad {#seguridad}

- Todas las rutas protegidas con autenticación (middleware de Next.js)

- Comunicación exclusiva mediante HTTPS

- No se almacenarn contraseñas en la base de datos

- Acceso a funciones administrativas restringido por rol

- Validación de datos en frontend y backend (Zod)

## 10.4 Disponibilidad {#disponibilidad}

- SLA objetivo del 99.9% aprovechando infraestructura de Vercel

- Manejo de errores con páginas de estado apropiadas

- Funcionalidad básica de consulta disponible, aunque fallen servicios externos

# 11. Roadmap de Desarrollo {#roadmap-de-desarrollo}

## Sprint 1 --- Base y Autenticación (Semana 1-2) {#sprint-1-base-y-autenticación-semana-1-2}

- Setup de proyecto Next.js + Tailwind + shadcn/ui

- Configuración de Neon + Prisma + esquema inicial

- Implementación de NextAuth.js con Google Provider

- Layout principal con navegación y protección de rutas

## Sprint 2 --- Inventario y Precios (Semana 3-4) {#sprint-2-inventario-y-precios-semana-3-4}

- CRUD completo de categorías y productos

- Configuración de márgenes por segmento

- Cálculo automático de precio sugerido

- Generación de lista de precios en PDF

## Sprint 3 --- Ventas Diarias (Semana 5-6) {#sprint-3-ventas-diarias-semana-5-6}

- Interfaz POS de registro de ventas

- Historial de transacciones con filtros

- Corte de caja diario

- Actualización automática de stock al vender

## Sprint 4 --- Reportes y Ajustes (Semana 7-8) {#sprint-4-reportes-y-ajustes-semana-7-8}

- Dashboard con KPIs principales

- Reportes de margen, rotación y ventas

- Gráficas interactivas con Recharts

- Pruebas finales y despliegue en Vercel

# 12. Criterios de Aceptación {#criterios-de-aceptación}

1.  El sistema permite iniciar sesión únicamente con Google y rechaza correos no autorizados

2.  Un producto puede registrarse con su costo y el precio sugerido se calcula automáticamente

3.  Al registrar una venta, el stock del producto se reduce correctamente

4.  El reporte de rotación muestra correctamente los productos sin movimiento en los últimos 30 días

5.  La lista de precios puede exportarse como PDF con todos los productos activos

6.  Los reportes de margen muestran correctamente el % de ganancia por producto y categoría

7.  Un usuario con rol Encargado no puede acceder a la configuración de márgenes

8.  La aplicación es completamente funcional en dispositivos móviles

*SweetStore Manager v1.0 --- Documento de Requisitos*

Generado: marzo 2026
