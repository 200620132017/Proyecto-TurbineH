# Web de presentación de TurbineH

Página estática (HTML, CSS y JavaScript sin dependencias ni compilación) que presenta el proyecto TurbineH y, en especial, la Práctica 2 (diseño del sistema).

## Ver en local

Hay que servirla por HTTP: los módulos JavaScript no cargan con `file://`.

- VS Code: clic derecho en `web/index.html` → *Open with Live Server*.
- O desde la raíz del repositorio: `npx serve web` (o cualquier servidor estático).

## Estructura

- `index.html`: la página.
- `css/page.css`: estilos propios de los visuales (arquitectura, UML, secuencias, modelo de datos).
- `assets/`: sistema de diseño, animaciones, diagramas e iconos (SVG locales).
- `img/`: diagramas PlantUML exportados y evidencias Scrum, copiados de `doc/` y `Entrega 2/`.

Todo el contenido procede del repositorio: `Entrega 2/entrega2/` (documentación, diagramas e informe Scrum), `Entrega 2/entrega1-actualizada/` y el código de `backend/`.
