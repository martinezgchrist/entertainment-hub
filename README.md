# Entertainment Hub

Plataforma web para descubrir, organizar y compartir contenido de entretenimiento: videojuegos, cine, series, música, humor, tutoriales y cultura digital.

## MVP incluido

- Navegación por categorías.
- Búsqueda por nombre, descripción y etiquetas.
- Filtro por tipo de recurso.
- Favoritos persistidos en el navegador mediante `localStorage`.
- Formulario para añadir enlaces externos.
- Eliminación de recursos personalizados.
- Diseño adaptable a escritorio y dispositivos móviles.
- Enlaces directos a las plataformas y fuentes originales.

## Tecnologías

- React
- Vite
- JavaScript
- CSS
- Lucide React

## Requisitos

Se recomienda Node.js 20.19+ o 22.12+.

## Instalación y ejecución

```bash
npm install
npm run dev
```

Abre la URL local que muestra Vite en la terminal.

## Compilar para producción

```bash
npm run build
npm run preview
```

La versión compilada se genera en `dist/`.

## Estructura actual

```text
entertainment-hub/
├── src/
│   ├── main.jsx
│   └── styles.css
├── index.html
├── vite.config.js
├── package.json
├── .gitignore
├── LICENSE
└── README.md
```

## Alcance y derechos de autor

Entertainment Hub funciona como catálogo y organizador de enlaces externos. No aloja, copia ni redistribuye películas, series, música, videojuegos u otros contenidos protegidos. Los derechos de cada recurso pertenecen a sus respectivos titulares.

## Próximas etapas

1. Modularizar la aplicación en componentes reutilizables.
2. Añadir backend, base de datos y cuentas de usuario.
3. Implementar un panel de administración.
4. Incorporar APIs oficiales y fuentes autorizadas.
5. Añadir recomendaciones y novedades verificables.
6. Preparar despliegue, pruebas y automatización CI/CD.
