<img src="docs/marca/banner.png" width="100%" alt="Agent UI: conversa con tu agente y decide con un clic">

# Conversa con tu agente en una pantalla

**La pantalla para hablar con tus agentes de IA desde un solo lugar, para quien tiene un negocio y no programa.**

Es parte de Arma tu Agente. ¡Préndela y saluda a tu equipo! La pantalla es sin costo; tu agente corre en Claude Code, con cuenta pagada.

<p align="center">
  <a href="#pártelo-en-5-minutos"><img src="docs/marca/boton-partir.png" width="270" alt="Partir en 5 minutos"></a>
  <a href="#conecta-tu-agente"><img src="docs/marca/boton-conectar.png" width="270" alt="Conectar mi agente"></a>
</p>

![La conversación con un agente, con sus cards a la izquierda y las metas arriba](docs/captura.png)

## Así se usa

<img src="docs/marca/como-se-usa.png" width="100%" alt="1, préndela. 2, conecta tu agente. 3, dile «Dale».">

## Qué puedes hacer

- **Conversar** con cada agente por separado y ver cuándo leyó tu mensaje.
- **Responder sus cards** con «Dale», «Cambiar», «Más info», «Después» o «Descartar», que tiene 5 segundos para deshacer.
- **Ver tus metas** arriba, con cuánto llevas y la fecha del sprint.
- **Saber quién está escuchando** antes de escribirle.

Es la pestaña «Agente» de [mi-oficina](https://github.com/arma-tu-agente/mi-oficina) como app aparte. Muestra y anota: no publica, no envía y no gasta nada por sí sola.

## Pártelo en 5 minutos

Necesitas un Mac, [Node](https://nodejs.org) 22.13 o más nuevo y Git. No hay nada más que instalar. En la Terminal:

```bash
git clone https://github.com/arma-tu-agente/agent-ui.git
cd agent-ui
node servidor.mjs
```

Abre <http://127.0.0.1:3068>. Vas a ver una pastelería inventada: son datos de ejemplo, para que mires todo sin miedo. Deja esa ventana de la Terminal abierta; para apagarla, `Control + C`.

## Conecta tu agente

Con la pantalla prendida, abre tu agente en Claude Code, **en este mismo computador**, y pégale esto (cambia la ruta por la tuya):

> Conéctate a mi pantalla. Está en `../agent-ui`. Lee su `CONECTAR-UN-AGENTE.md`, anótate como `mi-agente` y quédate escuchando en segundo plano. Cada vez que te llegue un mensaje, respóndeme ahí y vuelve a escuchar.

Por debajo usa tres comandos, desde la carpeta de agent-ui:

```bash
# 1 · se anota, una sola vez
node chat.mjs conectar mi-agente "Mi agente" "De qué se ocupa"

# 2 · escucha: espera tu mensaje, lo imprime y termina. Hay que lanzarlo de nuevo cada vez
node chat.mjs esperar --agente mi-agente

# 3 · responde
echo "Hola, ya estoy acá" | node chat.mjs responder --agente mi-agente
```

Elige su ficha en la pantalla y salúdalo. Si el punto está verde, te está escuchando. Para sumar otro agente, repite con otro nombre: `ventas`, `soporte`, el que quieras. El primero de la fila, «Tu agente», viene de fábrica: para usarlo, corre los comandos 2 y 3 sin `--agente`, y ponle nombre con `OFICINA_AGENTE`. El detalle de cards y metas está en [CONECTAR-UN-AGENTE.md](CONECTAR-UN-AGENTE.md).

La primera vez, Claude Code te pide permiso para correr `node chat.mjs`. Acéptalo para siempre en esa carpeta: si no, se queda esperando tu sí en cada mensaje.

## Para seguir

- [Hazla tuya: nombre, colores y equipo](GUIA.md#hazla-tuya-nombre-colores-y-equipo)
- [Ábrela desde el teléfono](GUIA.md#ábrela-desde-el-teléfono)
- [Úsala junto con Mi Oficina](GUIA.md#cómo-se-conecta-con-mi-oficina)
- [Todas las opciones](GUIA.md#configurar)
- [Lo que todavía no trae](GUIA.md#lo-que-todavía-no-trae)
- [Si algo falla](GUIA.md#si-algo-falla)

## Cómo se une con los otros dos

```mermaid
flowchart LR
    T["Tú"] <--> P["La pantalla<br/>agent-ui o mi-oficina"]
    P <--> D[("Carpeta de datos<br/>en tu computador")]
    D <-->|"chat.mjs"| A["mi-agente<br/>tu agente, en Claude Code"]
```

- [**mi-agente**](https://github.com/arma-tu-agente/mi-agente): el agente. Lo que sabe, lo que hace y lo que nunca hace sin tu sí.
- **agent-ui** (este repo): la pantalla para hablarle: chat, cards y metas.
- [**mi-oficina**](https://github.com/arma-tu-agente/mi-oficina): esa misma pantalla, más tu día, el mapa, Operaciones y Studio.

Parte con mi-agente y **una** pantalla. Las dos usan los mismos comandos y guardan los datos de la misma forma, así que puedes cambiarte después: parte la otra con la misma carpeta en `OFICINA_DATOS`.

## Dónde quedan tus datos

- **En tu computador:** el chat, tus respuestas y las metas quedan en `datos-ejemplo/oficina`, que no se sube a GitHub. Para usar tu propia carpeta, define `OFICINA_DATOS`.
- **La pantalla no manda nada afuera** y solo se abre desde tu computador, salvo que tú la publiques en internet, con clave. Si usas un túnel de Cloudflare, el tráfico pasa por sus servidores.
- **Lo que sí sale:** tu agente corre en Claude Code: lo que lee para trabajar, incluidos tus mensajes, lo procesa Claude en internet, con tu cuenta.

## Letras

Nunito y Silkscreen van con su licencia, SIL Open Font License 1.1, en `public/fuentes`.

## Licencia

**Úsala en lo tuyo, también en tu empresa.** Puedes cambiarla y compartirla con esta misma licencia. Lo que no puedes es venderla ni ofrecer con ella un producto o servicio que compita con este o con los de Villelabs.

Es la [PolyForm Shield 1.0.0](LICENSE.md): este resumen ayuda a leerla, pero manda el texto completo. © 2026 Álvaro Villena, Villelabs. Las letras Nunito y Silkscreen van con su propia licencia, SIL Open Font License 1.1.

## Sigue armando tu agente

<p align="center">
  <a href="https://github.com/arma-tu-agente/skills"><img src="docs/marca/ver-skills.png" width="49%" alt="Skills: menos pega repetida"></a>
  <a href="https://github.com/arma-tu-agente/mi-agente"><img src="docs/marca/ver-mi-agente.png" width="49%" alt="Mi-Agente: sabe cómo trabajas"></a>
  <a href="https://github.com/arma-tu-agente/mi-oficina"><img src="docs/marca/ver-mi-oficina.png" width="49%" alt="Mi Oficina: todo tu equipo"></a>
  <a href="https://github.com/arma-tu-agente/marketing-skills-arma-tu-agente"><img src="docs/marca/ver-marketing.png" width="49%" alt="Marketing: qué arreglar primero"></a>
</p>

<p align="center">
  <a href="https://villelab.com/arma-tu-agente/productos/"><img src="docs/marca/boton-productos.png" width="270" alt="Ver todo lo que hay"></a>
  <a href="https://armatuagente.cl"><img src="docs/marca/boton-curso.png" width="270" alt="Ir a armatuagente.cl"></a>
</p>
