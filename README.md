# Oficina Incremental

Juego incremental de navegador en el que todos los personajes son gatos. Te despiden de MegaCorp, montas una empresa en un garaje, contratas gatos, amplías la sala y acabas comprando MegaCorp.

HTML, CSS y JavaScript sin dependencias ni compilación: abre `index.html` en el navegador.

## Diseño

- **Partida con final:** termina al comprar MegaCorp, entre media hora y hora y media según el jugador. Sin prestigio ni progreso en segundo plano.
- **Una sola sala** con 8 zonas que se abren en orden.
- **Todo disponible desde el principio:** los gatos se cansan y pasan hambre desde el primer día, y todas las máquinas, mejoras y muebles están a la venta. El orden lo decide el jugador.
- **Tres árboles en un solo botón** (🌳 o tecla H): tu gato (puntos de nivel), tu equipo (cómo trabajan los gatos: rapidez, energía, encargos y equipo) y las máquinas. Los dos últimos se pagan con dinero, por niveles.
- **Todas las máquinas cuestan lo mismo**, y cada una que compras encarece la siguiente.
- **Tutorial mínimo:** una frase la primera vez que pasa cada cosa (`TIPS` en `js/world.js`), sin ventanas ni pausas.
- **De hacerlo tú a que se haga solo:** las máquinas van asumiendo tus tareas.

## Archivos

Los scripts se cargan en este orden (son globales, sin módulos):

| Archivo | Contenido |
|---|---|
| `js/data.js` | Zonas, máquinas, mejoras, talentos y logros. **Los precios están aquí.** |
| `js/economy.js` | Estado de la partida, fórmulas, costes y partidas antiguas |
| `js/sprites.js`, `js/caticons.js` | Dibujo de los gatos y de los iconos |
| `js/audio.js` | Sonidos |
| `js/zones.js` | Plano de la sala, jardín, cansancio y máquinas que se mueven |
| `js/world.js` | Lienzo, movimiento, tareas y consejos |
| `js/story.js` | Objetivos, diálogos y final |
| `js/juice.js`, `js/feel.js` | Efectos, fiebre y celebraciones |
| `js/extras.js` | Mobiliario y barra de avisos |
| `js/game.js` | Compras, automatización, guardado y bucle principal |
| `js/ui.js`, `js/progress.js`, `js/menu.js` | Interfaz, racha y menús |

La partida se guarda en `localStorage` con la clave `oficina-incremental-save-v1`.
