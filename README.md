# Polaris ZKTeco Bridge

This is a separate local bridge for Polaris. It must run on a machine inside the office network that can reach the ZKTeco fingerprint device by local IP.

It does not belong inside the Polaris cloud server. The flow is:

```text
ZKTeco device -> local bridge machine -> HTTPS -> Polaris cloud
```

## Requirements

- A local Linux/Windows machine in the same network as the ZKTeco device
- Node.js 18 or newer
- Internet access from the bridge machine to the Polaris domain
- Polaris server with the bridge push endpoint enabled

## Polaris Server Setup

On the Polaris cloud server, add a token to `/opt/Polaris-by-mahaz/.env`:

```env
ZKTECO_PUSH_TOKEN=your-long-random-secret
```

Generate a token:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Restart Polaris:

```bash
cd /opt/Polaris-by-mahaz
npm run pm2:restart
```

## Bridge Setup

Clone or copy this bridge project onto the local office machine.

Install:

```bash
chmod +x install-linux.sh
./install-linux.sh
```

Edit `.env`:

```env
POLARIS_PUSH_URL=https://your-polaris-domain.com
ZKTECO_PUSH_TOKEN=your-long-random-secret
ZKTECO_DEVICE_NAME=your-device-name
ZKTECO_DEVICE_IP=your-zkteco-local-ip
ZKTECO_DEVICE_PORT=4370
ZKTECO_BRIDGE_INTERVAL_SECONDS=60
```

The token must be exactly the same token configured on the Polaris server.

Replace:

- `https://your-polaris-domain.com` with your Polaris domain name.
- `your-device-name` with any readable name for the fingerprint device.
- `your-zkteco-local-ip` with the local IP address of the fingerprint device.
- `4370` with your ZKTeco port if it is different.

## Test Once

```bash
npm run once
```

Expected output:

```text
read=1636 imported=1 duplicates=1635 latest=2026-07-06T...
```

If `read` is old data only, the bridge machine is not reading the same device data you see locally.

## Run Continuously

```bash
npm run pm2:start
pm2 save
```

Logs:

```bash
npm run pm2:logs
```

Restart:

```bash
npm run pm2:restart
```

Stop:

```bash
npm run pm2:stop
```

## Important Notes

- The bridge reads ZKTeco by local IP, not ngrok.
- The bridge sends attendance to Polaris over HTTPS.
- Use ngrok/domain for web access if needed, but not for raw ZKTeco TCP.
- The Polaris server and bridge are separate deployments.
