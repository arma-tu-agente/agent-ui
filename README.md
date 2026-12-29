# agent-ui

**La pantalla para hablar con tus agentes de IA desde un solo lugar, para quien tiene un negocio y no programa.**

Es parte de Arma tu Agente. ¡Préndela y saluda a tu equipo!

![La conversación con un agente, con sus cards a la izquierda y las metas arriba](docs/captura.png)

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

## Hazla tuya: nombre, colores y equipo

```bash
cp ejemplo.env .env
open -e .env
```

Cambia lo que quieras y guarda. Por ejemplo:

```bash
OFICINA_NOMBRE="Taller Sur"
OFICINA_DUENO="Marta"
OFICINA_EQUIPO="Marta, Diego, Rosa"
OFICINA_COLOR="#ffb35c"
OFICINA_COLOR2="#8fd3c8"
OFICINA_DATOS="~/mis-datos"
```

Apaga la pantalla con `Control + C` y préndela de nuevo con `node servidor.mjs`. Con tu propia carpeta en `OFICINA_DATOS` ya no se ve la pastelería: parte vacía.

- **Los colores** van entre comillas y tienen que ser claros, porque el fondo es oscuro. Si uno no se lee, queda el de fábrica y te lo dice al partir.
- **El color de cada agente** se elige en la pantalla: clic derecho sobre su ficha. En el teléfono, mantenla apretada y suéltala.
- **El equipo:** cada persona elige quién es, arriba a la derecha, una vez por aparato. Sus mensajes salen con su nombre y el agente sabe quién le habla.

**Ojo:** todo el equipo ve lo mismo y usa la misma clave. El nombre lo elige cada uno, así que ordena la conversación, pero no prueba quién fue. Si necesitas una clave y chats propios para cada persona, eso lo trae [mi-oficina](https://github.com/arma-tu-agente/mi-oficina) en su versión de equipo.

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

## Ábrela desde el teléfono

La pantalla solo se abre en su computador. Para entrar desde el teléfono, o desde los otros computadores del equipo, necesita una dirección con HTTPS y una clave:

1. **Consigue la dirección** con un túnel. [TUNEL.md](TUNEL.md) explica dos caminos: Cloudflare, con un dominio, o Tailscale, sin dominio.
2. **Ponla en `.env`**, sin `https://`: `OFICINA_PUBLICO="agentes.tuempresa.cl"`. Apaga la pantalla y préndela de nuevo.
3. **Crea la clave.** En otra ventana de la Terminal, en esta carpeta: `node candado.mjs enlace`. Abre el enlace que te muestra y elige una clave de 12 letras o más. El enlace sirve una vez y dura 24 horas.
4. **Compruébala** antes de contarle a nadie: `node comprueba.mjs https://agentes.tuempresa.cl`.
5. **En cada teléfono**, abre la dirección, entra con la clave y elige quién eres. En iPhone: Compartir, «Agregar a inicio», y queda como una app.

Para cambiar la clave, o si alguien deja el equipo, repite el paso 3: la clave nueva cierra todas las sesiones.

El computador no se puede dormir: si se duerme, la pantalla se cae para todos. Enchufado y con la tapa abierta, pártela así: `caffeinate -is node servidor.mjs`.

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
- **La pantalla no manda nada afuera** y solo se abre desde tu computador, salvo que tú la publiques en internet, con clave. Si usas un túnel de Cloudflare, el tráfico pasa por sus servidores.
- **Lo que sí sale:** tu agente corre en Claude Code: lo que lee para trabajar, incluidos tus mensajes, lo procesa Claude en internet, con tu cuenta.

## Configurar

Va en `.env`, o antes del comando: `OFICINA_PUERTO=3080 node servidor.mjs`. Lo que escribes en la Terminal manda sobre el `.env`. Todo es opcional.

| Variable | Qué es | Por defecto |
|---|---|---|
| `OFICINA_NOMBRE` | el nombre de la pantalla, hasta 24 letras | «AGENT UI» |
| `OFICINA_DUENO` | tu nombre | «Tu nombre» |
| `OFICINA_EQUIPO` | las personas que la usan, separadas por coma, hasta 12 | vacío: una sola persona |
| `OFICINA_AGENTE` | el nombre del agente principal | «Tu agente» |
| `OFICINA_COLOR` y `OFICINA_COLOR2` | tus dos colores | `"#ff3d8e"` y `"#6ec6f2"` |
| `OFICINA_DATOS` | tu carpeta de datos | `datos-ejemplo/oficina` |
| `OFICINA_PUERTO` | el puerto | 3068 |
| `OFICINA_PUBLICO` | el nombre de tu dirección, si la abres a internet | vacío: solo este computador |
| `OFICINA_TUNEL` | `cloudflare`, u `otro` si usas Caddy o nginx. Tailscale se reconoce solo | `cloudflare` |
| `OFICINA_CANDADO` | dónde se guarda la huella de tu clave | `<OFICINA_DATOS>/candado` |
| `OFICINA_DOMINIO_UI` | el dominio de las pantallas propias de tus agentes | vacío: no se aceptan |
| `OFICINA_CANAL_YT` | tu canal de YouTube, para la meta de suscriptores | vacío |

Desde internet siempre pide clave. Mientras no la crees, esa dirección no muestra nada. **En el computador donde corre no pide clave:** quien lo use, entra.

- **Intentos:** 5 por dirección cada 15 minutos (una red IPv6 cuenta como una sola). Muchos intentos desde muchas direcciones no te dejan afuera: van más lento, y tu aparato de siempre no hace esa fila.
- **Sesión:** dura 30 días. Al cerrarla, un pedido que venía en camino ya no se ejecuta.
- **Pruebas:** `node --test pruebas/*.test.mjs` prende pantallas de prueba en puertos libres, con datos temporales, y las apaga al terminar.
- **Antes de publicar cambios tuyos:** `node privacidad.mjs` busca rutas de tu computador, correos, teléfonos y claves en los archivos y en la historia de git.

## Lo que todavía no trae

- **Llamar por voz a tu agente**, y mandarle fotos, audios o archivos. Eso está en mi-oficina.
- **Avisos en el teléfono** con la pantalla cerrada.
- **Agentes en otro computador** sin SSH: hoy el agente corre donde está la pantalla.

## Si algo falla

- **Dice que el puerto está ocupado:** puede que la pantalla ya esté prendida en otra ventana. Ciérrala o parte con otro: `OFICINA_PUERTO=3080 node servidor.mjs`, y abre <http://127.0.0.1:3080>.
- **Tu agente no aparece:** la pantalla y tu agente usan carpetas de datos distintas. Con `OFICINA_DATOS` en el archivo `.env` leen siempre la misma; si la escribiste en la Terminal, tu agente también la necesita.
- **Tu agente aparece, pero no contesta:** corre `node chat.mjs agentes`. Si no dice «escuchando», pídele que vuelva a escuchar: la espera termina con cada mensaje.
- **Desde el teléfono sale `{"error":"No"}`:** `OFICINA_PUBLICO` no es igual al nombre de la dirección, o falta apagar y prender la pantalla.

## Letras

Nunito y Silkscreen van con su licencia, SIL Open Font License 1.1, en `public/fuentes`.

## Licencia

**Úsala en lo tuyo, también en tu empresa.** Puedes cambiarla y compartirla con esta misma licencia. Lo que no puedes es venderla ni ofrecer con ella un producto o servicio que compita con este o con los de Villelabs.

Es la [PolyForm Shield 1.0.0](LICENSE.md): este resumen ayuda a leerla, pero manda el texto completo. © 2026 Álvaro Villena, Villelabs. Las letras Nunito y Silkscreen van con su propia licencia, SIL Open Font License 1.1.
