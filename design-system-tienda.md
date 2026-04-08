# Design System — Tienda

Sistema de colores derivado de la identidad de la iglesia, adaptado para una tienda de dulces, botanas y refrescos con tono cálido y familiar.

---

## Paleta de colores

### Colores compartidos con la iglesia

Estos colores se mantienen para preservar el vínculo institucional.

| Token | Hex | Uso |
|---|---|---|
| `brand-blue` | `#004aad` | Botones primarios, encabezados, nav |
| `brand-yellow` | `#ffde59` | Precios, ofertas, etiquetas de atención |
| `brand-black` | `#000000` | Texto de alto contraste (uso puntual) |
| `brand-gray` | `#a6a6a6` | Texto secundario, precios tachados, fechas |
| `brand-white` | `#ffffff` | Fondos de tarjetas, modales |

### Colores nuevos — identidad tienda

Estos colores diferencian la tienda de la iglesia y aportan calidez comercial.

| Token | Hex | Uso |
|---|---|---|
| `store-orange` | `#ff6b35` | Color principal de la tienda, banners, encabezados de producto |
| `store-cream` | `#fff5ee` | Fondo general de la app (sustituye el blanco puro) |
| `store-charcoal` | `#2d2d2d` | Texto principal (más suave que el negro puro) |

### Gradiente de marca

```
De: #ffde59 (amarillo)
A:  #ff914d (naranja medio)
Ángulo: 90°
```

Usar exclusivamente en CTAs importantes y elementos destacados. No abusar.

---

## Configuración en Tailwind 4.1

En Tailwind 4.1 la configuración de colores personalizados se hace directamente en CSS usando `@theme`. No se necesita `tailwind.config.js` para esto.

### En tu archivo CSS principal (ej. `app.css` o `globals.css`)

```css
@import "tailwindcss";

@theme {
  /* Colores compartidos con la iglesia */
  --color-brand-blue:    #004aad;
  --color-brand-yellow:  #ffde59;
  --color-brand-black:   #000000;
  --color-brand-gray:    #a6a6a6;
  --color-brand-white:   #ffffff;

  /* Colores propios de la tienda */
  --color-store-orange:   #ff6b35;
  --color-store-cream:    #fff5ee;
  --color-store-charcoal: #2d2d2d;

  /* Variantes de opacidad útiles (generadas automáticamente por Tailwind) */
  /* Se pueden usar como bg-brand-blue/80, text-store-orange/60, etc. */
}
```

> Tailwind 4.1 genera automáticamente las utilidades `bg-*`, `text-*`, `border-*`, `ring-*`, `fill-*` y `stroke-*` para cada color definido en `@theme`.

---

## Uso en clases de Tailwind

### Fondos

```html
<!-- Fondo general de la app -->
<body class="bg-store-cream">

<!-- Banner / header de producto -->
<div class="bg-store-orange">

<!-- Sección institucional / navbar -->
<div class="bg-brand-blue">

<!-- Tarjeta de producto -->
<div class="bg-brand-white">
```

### Texto

```html
<!-- Texto principal en la app -->
<p class="text-store-charcoal">

<!-- Precio destacado / oferta -->
<span class="text-brand-yellow">

<!-- Texto sobre fondo naranja o azul -->
<h2 class="text-brand-white">

<!-- Texto secundario: fechas, SKU, descripción corta -->
<span class="text-brand-gray">
```

### Botones

```html
<!-- Botón primario (acción principal: agregar, comprar) -->
<button class="bg-brand-blue text-brand-white hover:bg-brand-blue/90">
  Agregar al carrito
</button>

<!-- Botón secundario (ver detalle, cancelar) -->
<button class="border border-brand-blue text-brand-blue hover:bg-brand-blue/10">
  Ver producto
</button>

<!-- Botón de oferta / CTA destacado -->
<button class="bg-store-orange text-brand-white hover:bg-store-orange/90">
  Ver oferta
</button>
```

### Gradiente de marca

```html
<!-- Banner principal / hero -->
<div class="bg-gradient-to-r from-brand-yellow to-[#ff914d] text-store-charcoal">
  Oferta de temporada
</div>

<!-- Texto con gradiente (títulos especiales) -->
<h1 class="bg-gradient-to-r from-brand-yellow to-[#ff914d] bg-clip-text text-transparent">
  ¡Nuevos sabores!
</h1>
```

> `#ff914d` es el naranja final del gradiente original. Como no está registrado como token, se usa con la sintaxis de valor arbitrario `[#ff914d]`.

### Bordes y separadores

```html
<!-- Borde de tarjeta de producto -->
<div class="border border-brand-gray/30 rounded-xl">

<!-- Borde de elemento activo / seleccionado -->
<div class="border-2 border-brand-blue">

<!-- Línea divisora suave -->
<hr class="border-brand-gray/20">
```

### Etiquetas y badges

```html
<!-- Categoría: botana, dulce, refresco -->
<span class="bg-store-orange/10 text-store-orange text-xs font-semibold px-2 py-1 rounded-full">
  Botana
</span>

<!-- Badge institucional (tienda, iglesia) -->
<span class="bg-brand-blue/10 text-brand-blue text-xs font-semibold px-2 py-1 rounded-full">
  Tienda
</span>

<!-- Badge de oferta -->
<span class="bg-brand-yellow text-store-charcoal text-xs font-bold px-2 py-1 rounded-full">
  Oferta
</span>
```

---

## Reglas de uso

| Regla | Descripción |
|---|---|
| Fondo general | Siempre `store-cream`, nunca blanco puro en el body |
| Texto principal | `store-charcoal` para párrafos, no `brand-black` |
| Acción principal | `brand-blue` para botones de compra y navegación |
| Acento de tienda | `store-orange` en encabezados de sección y banners de producto |
| Ofertas y precios | `brand-yellow` sobre fondos oscuros (azul, naranja, carbón) |
| Gradiente | Solo en heroes, CTAs especiales y campañas. Máximo 1 por pantalla |
| Texto sobre naranja | `brand-white` siempre |
| Texto sobre amarillo | `store-charcoal` siempre (el negro puro es demasiado duro) |

---

## Tipografía

| Rol | Fuente | Peso | Uso |
|---|---|---|---|
| Títulos / H1–H2 | Sora | 700 | Nombres de categoría, banners, headlines |
| Subtítulos / H3 | Sora | 600 | Nombre de producto, secciones |
| Cuerpo | DM Sans | 400 | Descripciones, párrafos |
| UI (botones, labels) | DM Sans | 500–600 | Botones, etiquetas, navegación |
| Precios | DM Sans | 700 | Precio principal siempre en negrita |

```css
@theme {
  --font-sans: 'DM Sans', sans-serif;
  --font-display: 'Sora', sans-serif;
}
```

```html
<!-- Título con Sora -->
<h1 class="font-display font-bold text-store-charcoal">

<!-- Cuerpo con DM Sans -->
<p class="font-sans text-brand-gray">
```

---

*Versión 1.0 — Tienda / Sistema derivado de identidad institucional*
