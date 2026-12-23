# Hábitos

Dos apps personales para registrar hábitos diarios, con el mismo motor y datos separados:

| App | Dirección | Estilo | Datos (repositorio privado) |
|---|---|---|---|
| **Hábitos** (Julián) | https://wpiruna.github.io/habitos/ | «Aura», anime de entrenamiento | `habitos-datos` |
| **Hábitos Carol** | https://wpiruna.github.io/habitos/carol/ | «Acuarela de mimos», con Jupi y Paquita | `habitos-carol-datos` |

Son PWA: se instalan en el móvil (Android/iPhone) y en el PC desde el navegador, y funcionan sin conexión.
Cada app guarda sus datos con claves propias en el dispositivo y sincroniza con su propio repositorio:
nunca se mezclan.

## Qué hace (Hábitos de Julián)

- **Hoy**: marcas cada hábito con un toque. La nota del día (0–100, más hasta +10 de plus por tomar el sol) es tu *nivel de poder* y sube de rango:
  Aprendiz → Guerrero (40) → Élite (70) → Legendario (90). Peso, tensión, misiones del día y nota libre.
- **Descansos** (fuerza, abdominales y aeróbico; se cambia en Ajustes): al día siguiente de entrenar no puntúan, a los dos
  días valen la mitad y su peso se reparte entre los demás hábitos. Con el objetivo de la semana cumplido, no hacerlos no resta.
- **Progreso**: evolución de la nota, de cada hábito, del peso y la tensión; mapa del año y revisión semanal.
- **Logros**: nivel por experiencia acumulada, racha con comodín semanal, objetivos de la semana y medallas.
- **Ajustes**: sincronización con GitHub, copias (JSON/CSV), objetivos semanales, hábitos y opciones editables.

## Hábitos Carol

- **Hoy**: 30 hábitos en ocho secciones (Levantarse, Cuerpo, Calma, Mente, Cuidado personal, Casa y organización,
  Amorcitos y Tareas obligatorias), con los puntos que eligió Carol. El día se puntúa sobre 100 *huellitas*;
  hay dos opciones que restan, pero la nota nunca baja de 0. Menos de 50 es «a mejorar», 50–59 «regular»,
  60–74 «día bueno» y 75 o más «excelente». Cada hábito enseña cómo va su meta de la semana.
  El corazón se llena y Jupi y Paquita se despiertan a medida que avanza el día. Al guardar, una pequeña celebración.
- **Pendientes**: lista de tareas con nombre. Al marcarlas pasan tachadas a «Hechas», donde siguen dos semanas y luego
  desaparecen. Se sincronizan con el resto de los datos.
- **Progreso**: evolución de las huellitas y de cada hábito.
- **Logros**: niveles de jardín (Semillita → Bosque de mimos), días con mimos (60 o más), objetivos de la semana y postales.
- **Ajustes**: igual que en la app de Julián.

## Dónde están los datos

- En el dispositivo (IndexedDB), siempre.
- Si lo conectas en Ajustes, en un archivo `habitos.json` dentro de un repositorio **privado** de GitHub
  (`habitos-datos` para Julián, `habitos-carol-datos` para Carol). Cada cambio es un commit: el historial es tu copia de seguridad.
  Este repositorio (`habitos`) solo contiene el código de la app, nunca datos.
- La primera vez que un dispositivo se conecta a un repositorio con datos, manda lo del repositorio y se añade lo que
  solo estuviera en el dispositivo. Después gana, día a día, el cambio más reciente.

## Desarrollo

```bash
npm install
npm run dev        # servidor local, app de Julián
npm run dev:carol  # servidor local, app de Carol
npm test           # pruebas de la lógica (puntuación, rachas, logros, sincronización)
npm run build      # genera dist/ (Julián) y dist/carol/ (Carol)
```

Estructura: `src/core/` es el motor común (modelo, guardado, sincronización, estadísticas, ajustes);
`src/julian/` y `src/carol/` tienen la interfaz y el perfil de cada app (hábitos, niveles, logros).

Cada push a `main` publica la app en GitHub Pages (`.github/workflows/pages.yml`).
Los iconos se regeneran desde `public/favicon.svg` con `npm run icons` y, los de Carol, desde
`carol/public/favicon.svg` con `npm run icons:carol` (necesitan Playwright).
