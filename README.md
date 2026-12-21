# Hábitos

App personal para registrar hábitos diarios, con estética «Aura» de anime de entrenamiento.
Es una PWA: se instala en el móvil (Android/iPhone) y en el PC desde el navegador, y funciona sin conexión.

## Qué hace

- **Hoy**: marcas cada hábito con un toque. La nota del día (0–100, más hasta +10 de plus por tomar el sol) es tu *nivel de poder* y sube de rango:
  Aprendiz → Guerrero (40) → Élite (70) → Legendario (90). Peso, tensión, misiones del día y nota libre.
- **Progreso**: evolución de la nota, de cada hábito, del peso y la tensión; mapa del año y revisión semanal.
- **Logros**: nivel por experiencia acumulada, racha con comodín semanal, objetivos de la semana y medallas.
- **Ajustes**: sincronización con GitHub, copias (JSON/CSV), objetivos semanales, hábitos y opciones editables.

## Dónde están los datos

- En el dispositivo (IndexedDB), siempre.
- Si lo conectas en Ajustes, en un archivo `habitos.json` dentro de un repositorio **privado** de GitHub
  (por ejemplo `habitos-datos`). Cada cambio es un commit: el historial es tu copia de seguridad.
  Este repositorio (`habitos`) solo contiene el código de la app, nunca datos.

## Desarrollo

```bash
npm install
npm run dev      # servidor local
npm test         # pruebas de la lógica (puntuación, rachas, logros, sincronización)
npm run build    # genera dist/
```

Cada push a `main` publica la app en GitHub Pages (`.github/workflows/pages.yml`).
Los iconos se regeneran desde `public/favicon.svg` con `npm run icons` (necesita Playwright).
