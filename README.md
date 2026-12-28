# agent-ui

**La pantalla para hablar con tus agentes de IA desde un solo lugar, para quien tiene un negocio y no programa.**

Es parte de Arma tu Agente. ¡Préndela y saluda a tu equipo!

![La conversación con un agente, con sus cards a la izquierda y las metas arriba](docs/captura.png)

## Qué puedes hacer

- **Conversar** con cada agente por separado y ver cuándo leyó tu mensaje.
- **Responder sus cards** con «Dale», «Cambiar», «Más info» o «Después».
- **Ver tus metas** arriba, con cuánto llevas y la fecha del sprint.
- **Saber quién está escuchando** antes de escribirle.

Es la pestaña «Agente» de [mi-oficina](https://github.com/arma-tu-agente/mi-oficina) como app aparte. Muestra y anota: no publica, no envía y no gasta nada por sí sola.

## Pártelo en 5 minutos

Necesitas un Mac, [Node](https://nodejs.org) 22.13 o más nuevo, Git y acceso a este repo (es privado: entra con la cuenta de GitHub que invitaron). No hay nada más que instalar.

En la Terminal:

```bash
git clone https://github.com/arma-tu-agente/agent-ui.git
cd agent-ui
OFICINA_DUENO="Tu nombre" node servidor.mjs
```

Abre <http://127.0.0.1:3068>. Vas a ver una pastelería inventada: son datos de ejemplo, para que mires todo sin miedo. Deja esa ventana de la Terminal abierta; para apagarla, `Control + C`.

## Conecta tu agente

Con la pantalla prendida, abre tu agente en Claude Code, en este mismo computador, y pégale esto (cambia la ruta por la tuya):

> Conéctate a mi pantalla. Está en `../agent-ui`. Lee su `CONECTAR-UN-AGENTE.md`, anótate como `mi-agente` y quédate escuchando. Cada vez que te llegue un mensaje, respóndeme y vuelve a escuchar.

Por debajo usa los mismos tres comandos que mi-oficina, desde la carpeta de agent-ui:

```bash
node chat.mjs conectar mi-agente "Mi agente" "De qué se ocupa"
node chat.mjs esperar --agente mi-agente
echo "Hola, ya estoy acá" | node chat.mjs responder --agente mi-agente
```

El segundo se queda esperando hasta que le escribas. Elige su ficha en la pantalla y salúdalo. El detalle de cards y metas está en [CONECTAR-UN-AGENTE.md](CONECTAR-UN-AGENTE.md).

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

## Cómo se conecta con Mi oficina

agent-ui es la pestaña «Agente» de Mi oficina, sola. No se hablan entre ellas: las dos leen y escriben la misma carpeta de datos. Para verlas juntas, parte las dos con la misma `OFICINA_DATOS`:

```bash
# en la carpeta de mi-oficina
OFICINA_DATOS="$HOME/mis-datos" node servidor.mjs     # http://127.0.0.1:3064
# en otra ventana, en la carpeta de agent-ui
OFICINA_DATOS="$HOME/mis-datos" node servidor.mjs     # http://127.0.0.1:3068
```

Tu agente usa esa misma variable en sus comandos, y los puede correr desde cualquiera de las dos carpetas. Lo que probamos con las dos prendidas:

- Un mensaje escrito en agent-ui se ve en Mi oficina, y al revés. El agente lo recibió y respondió una sola vez.
- El panel, las metas, los colores y la clave son los mismos en las dos.
- 400 mensajes enviados a la vez, mitad por cada pantalla: llegaron todos.

Tres cosas que conviene saber:

- **Una sola escucha por agente.** Si lo dejas escuchando dos veces, no hay un seguro que impida que responda doble.
- **Los colores:** si cambias el color de dos agentes en el mismo instante, uno desde cada pantalla, se puede perder uno. Vuelve a elegirlo.
- **«Tu agente»**, el que viene de fábrica: Mi oficina le arma un panel sola, con lo que espera tu sí. agent-ui muestra solo el panel que él publique.

## Dónde quedan tus datos

- **En tu computador:** el chat, tus respuestas y las metas quedan en `datos-ejemplo/oficina`, que no se sube a GitHub. Para usar tu propia carpeta, define `OFICINA_DATOS`.
- **La pantalla no manda nada afuera** y solo se abre desde tu computador, salvo que tú la publiques en internet, con clave.
- **Lo que sí sale:** tu agente corre en Claude Code: lo que lee para trabajar, incluidos tus mensajes, lo procesa Claude en internet, con tu cuenta.

## Configurar

Todo es opcional y va antes de `node servidor.mjs`, como `OFICINA_DUENO` más arriba:

| Variable | Qué es | Por defecto |
|---|---|---|
| `OFICINA_DUENO` | tu nombre | «Tu nombre» |
| `OFICINA_DATOS` | tu carpeta de datos | `datos-ejemplo/oficina` |
| `OFICINA_PUERTO` | el puerto | 3068 |
| `OFICINA_PUBLICO` | el dominio, si la publicas en internet con un túnel de Cloudflare | vacío: solo este computador |
| `OFICINA_CANDADO` | dónde se guarda la huella de tu clave | `<OFICINA_DATOS>/candado` |
| `OFICINA_DOMINIO_UI` | el dominio de las pantallas propias de tus agentes | vacío: no se aceptan |
| `OFICINA_CANAL_YT` | tu canal de YouTube, para la meta de suscriptores | vacío |

Desde internet siempre pide clave. La creas con un enlace de un solo uso, que dura 24 horas: `OFICINA_PUBLICO=tu.dominio node candado.mjs enlace` (con tu `OFICINA_DATOS`, si la cambiaste). Mientras no la crees, el dominio no muestra nada.

- **Intentos:** 5 por dirección cada 15 minutos (una red IPv6 cuenta como una sola). Muchos intentos desde muchas direcciones no te dejan afuera: van más lento, y tu aparato de siempre no hace esa fila.
- **Sesión:** dura 30 días. Al cerrarla, un pedido que venía en camino ya no se ejecuta.
- **Pruebas:** `node --test pruebas/*.test.mjs` prende pantallas de prueba en puertos libres, con datos temporales, y las apaga al terminar.

## Si algo falla

- **Sale `EADDRINUSE`:** ya hay algo en ese puerto. Ciérralo o parte con otro: `OFICINA_PUERTO=3080 node servidor.mjs`, y abre <http://127.0.0.1:3080>.
- **Tu agente no aparece:** la pantalla y tu agente usan carpetas de datos distintas. Si definiste `OFICINA_DATOS` en una, úsala también en la otra.
- **Tu agente aparece, pero no contesta:** corre `node chat.mjs agentes`. Si no dice «escuchando», pídele que vuelva a escuchar: la espera termina con cada mensaje.
