# Abrir la pantalla al teléfono y a tu equipo

agent-ui escucha solo en `127.0.0.1`: desde otro aparato no se abre, ni en el mismo wifi. Para entrar desde afuera necesita una dirección con **HTTPS**. Hay dos caminos. Elige uno.

| | A · Cloudflare Tunnel | B · Tailscale |
|---|---|---|
| Necesitas | Un dominio cuyo DNS lo maneje Cloudflare | Tailscale instalado en cada computador y teléfono |
| Quién llega a la página de entrada | Cualquiera en internet que tenga la dirección | Solo los aparatos de tu red privada |
| Costo | El túnel, USD 0; el dominio, si no tienes uno | Mira su [página de precios](https://tailscale.com/pricing): el plan sin costo es solo para uso no comercial |
| En el teléfono | Abre la dirección y listo | Hay que tener Tailscale prendido |
| Quién ve pasar los datos | Cloudflare técnicamente puede leerlos | Viajan cifrados de aparato a aparato |

**Qué está probado:** cómo responde agent-ui a los pedidos que manda cada túnel, el tope de intentos en ambos casos y `comprueba.mjs`, con pruebas automáticas. **Qué no:** los comandos de `cloudflared` y `tailscale`, que salen de su documentación oficial (28-dic-2026), ni un teléfono real. Por eso el paso «Comprueba» no es opcional.

## Camino A · Cloudflare, con dominio

**Ojo:** agregar un dominio a Cloudflare mueve todo su DNS, también el del sitio web y el correo. Si el dominio de tu empresa no está en Cloudflare y no quieres tocarlo, compra uno aparte solo para esto.

En el computador de la pantalla, con [Homebrew](https://brew.sh) instalado (o baja el conector de su [página de descargas](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/downloads/)):

```bash
brew install cloudflared
cloudflared tunnel login                 # se abre el navegador: elige tu dominio
cloudflared tunnel create agentes        # te muestra un identificador largo (UUID)
```

El archivo `<UUID>.json` que queda en `~/.cloudflared/` es la llave del túnel: no lo copies ni lo subas a ningún repo. Ahora crea `~/.cloudflared/config.yml`:

```yaml
tunnel: <UUID>
credentials-file: /Users/<tu-usuario>/.cloudflared/<UUID>.json
ingress:
  - hostname: agentes.tuempresa.cl
    service: http://127.0.0.1:3068
  - service: http_status:404
```

No agregues `httpHostHeader`: la pantalla compara el nombre que llega con `OFICINA_PUBLICO`. Después:

```bash
cloudflared tunnel ingress validate
cloudflared tunnel route dns agentes agentes.tuempresa.cl
```

1. En el panel de Cloudflare, en tu dominio: SSL/TLS → Edge Certificates → prende «Always Use HTTPS».
2. En el `.env` de agent-ui: `OFICINA_PUBLICO="agentes.tuempresa.cl"`. Apaga la pantalla y préndela de nuevo.
3. Prende el túnel: `cloudflared tunnel run agentes`. Cuando funcione, `cloudflared service install` lo deja partiendo solo cuando inicias sesión.

## Camino B · Tailscale, sin dominio

1. Instala [Tailscale](https://tailscale.com/download) en el computador de la pantalla e inicia sesión. Ponle al computador un nombre neutro: queda en un registro público de certificados.
2. En el panel de Tailscale, en DNS, activa MagicDNS y HTTPS Certificates.
3. En la Terminal: `tailscale serve --bg 3068`. Te muestra una dirección como `https://agentes.tu-red.ts.net`.
4. En el `.env` de agent-ui: `OFICINA_PUBLICO="agentes.tu-red.ts.net"`. Apaga la pantalla y préndela de nuevo.
5. Invita a cada persona a tu red. Cada una instala Tailscale en su teléfono y en su computador.

**No uses `tailscale funnel`:** eso sí la publica en internet.

## Crea la clave

En la carpeta de agent-ui, en el computador de la pantalla:

```bash
node candado.mjs enlace
```

Abre el enlace y elige una clave de 12 letras o más: tres o cuatro palabras que no tengan que ver contigo. El enlace sirve una vez y dura 24 horas. Dásela a tu equipo en persona o por un canal privado.

## Comprueba

Desde **otro** computador, con Node y una copia de esta carpeta:

```bash
node comprueba.mjs https://agentes.tuempresa.cl
```

Pide lo mismo que pediría un desconocido y dice qué pasó. Si termina en «Todo bien», cuéntale a tu equipo. Si algo sale `MAL`, ciérrala. Gasta 1 de los 5 intentos de clave que tiene esa conexión cada 15 minutos; con `--freno` prueba el tope y la deja esperando 15 minutos.

## Ciérrala

- **Al tiro:** deja `OFICINA_PUBLICO=""` en el `.env`, apaga la pantalla y préndela de nuevo. Todo lo que llegue por el túnel recibe un 403.
- **El túnel de Cloudflare:** `Control + C`, o `cloudflared service uninstall` si quedó como servicio.
- **Tailscale:** `tailscale serve reset`.

## Si algo no anda

| Qué ves | Qué es |
|---|---|
| `{"error":"No"}` | `OFICINA_PUBLICO` no es igual al nombre de la dirección, o falta apagar y prender la pantalla |
| Un error de Cloudflare (502 o 1033) | La pantalla o el túnel están apagados |
| «Todavía no hay clave» | Falta `node candado.mjs enlace` |
| «Muchos intentos. Espera 15 minutos» | El tope cortó a esa conexión: se levanta solo |

**Si usas otro proxy (Caddy, nginx):** tiene que conservar el nombre (`Host`) y mandar `X-Forwarded-For`, y va `OFICINA_TUNEL="otro"` en el `.env`. No lo probamos.
