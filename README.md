# Aprende con Pingui Dev 🐧

Versión pública de **Aprende con Pingui Dev**, una web de lecciones cortas en español sobre Git, GitHub, JavaScript, PHP y Laravel, PostgreSQL, CI/CD y más.

**🌐 Web:** https://alejandrogonzalezchavez742-cyber.github.io/Aprende_con_Pingui_Dev_V2/

## Qué hay en este repositorio

Es un **sitio estático** (solo HTML, CSS, JavaScript e imágenes) que se publica con **GitHub Pages**. No tiene servidor ni base de datos.

El contenido se escribe en el panel de administración del proyecto Laravel [Aprende_con_Pingui_Dev](https://github.com/alejandrogonzalezchavez742-cyber/Aprende_con_Pingui_Dev) (con PostgreSQL), y el comando `php artisan pingui:publicar` lo convierte en las páginas de este repositorio.

> ⚠️ **No edites a mano las páginas generadas.** Cada publicación las vuelve a crear desde cero. Los cambios de contenido se hacen en el panel.

Lo único que se mantiene a mano en este repo es:

| Archivo | Para qué |
|---|---|
| `README.md` | Este documento |
| `.github/workflows/verificar-pr.yml` | La CI que revisa cada PR |
| `.github/scripts/verificar-sitio.mjs` | Las pruebas del sitio que ejecuta la CI |

## Cómo se publica

`main` está **protegida**: nadie hace push directo, todo cambio entra por un Pull Request.

```
panel admin ──► pingui:publicar ──► rama publicacion/<fecha> ──► PR
                                                                  │
                              CI ✅ ──► auto-merge ──► GitHub Pages 🚀
                              CI ❌ ──► el PR queda abierto, no se publica nada
```

1. En el proyecto Laravel: `npm run build && php artisan pingui:publicar`.
2. El comando actualiza `main`, genera el sitio, lo sube a una rama nueva y abre el PR con auto-merge.
3. Si la CI pasa, GitHub une el PR, borra la rama y GitHub Pages publica en uno o dos minutos.

## CI: qué se revisa en cada PR

| Check | Qué comprueba |
|---|---|
| **Sin conflictos con main** | Que la rama se pueda unir con `main` sin conflictos |
| **Pruebas del sitio** | Sobre el resultado ya unido: que existan las páginas clave, que los enlaces internos funcionen, que no haya marcadores de conflicto ni enlaces al panel de administración, y que el índice del buscador sea válido |
| **PR abiertos siguen sin conflictos** | Cada vez que `main` cambia, avisa en los PR abiertos que hayan quedado en conflicto |

Los dos primeros son **obligatorios** para hacer merge (regla `proteger-main`).

Para ejecutar las pruebas del sitio en tu equipo (necesitas Node.js, sin dependencias):

```bash
node .github/scripts/verificar-sitio.mjs
```

## Estructura

```
index.html            Portada
404.html              Página de error (el iglú que se derrumba)
aprende/<lección>/    Una carpeta por lección
temas/<tema>/         Página de cada tema y sus subtemas
buscar/               Buscador estático
search-index.json     Índice que usa el buscador
build/                CSS y JavaScript compilados
storage/              Imágenes de las lecciones
images/, devicons/    Imágenes del sitio y logos de los temas
.nojekyll             Indica a GitHub Pages que sirva los archivos tal cual
```
