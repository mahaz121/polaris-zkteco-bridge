#!/usr/bin/env node
require('dotenv').config();
const ZKLib = require('zklib-js');

const polarisUrl = String(process.env.POLARIS_PUSH_URL || '').replace(/\/+$/, '');
const token = process.env.ZKTECO_PUSH_TOKEN || '';
const deviceName = process.env.ZKTECO_DEVICE_NAME || '';
const deviceIp = process.env.ZKTECO_DEVICE_IP || '';
const devicePort = Number(process.env.ZKTECO_DEVICE_PORT || 4370);
const intervalSeconds = Number(process.env.ZKTECO_BRIDGE_INTERVAL_SECONDS || 60);
const connectTimeout = Number(process.env.ZKTECO_CONNECT_TIMEOUT_MS || 20000);
const commandTimeout = Number(process.env.ZKTECO_COMMAND_TIMEOUT_MS || 10000);

function compactId(value) {
  return value === undefined || value === null ? '' : String(value).trim();
}

function rowsFromResult(result) {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.records)) return result.records;
  if (Array.isArray(result?.data?.records)) return result.data.records;
  return [];
}

function buildUserIdMap(usersResult) {
  const users = rowsFromResult(usersResult);
  const map = {};
  users.forEach(user => {
    const userId = compactId(user.userId || user.userid || user.userID || user.deviceUserId || user.pin);
    if (!userId) return;
    [user.uid, user.userSn, user.userSN, user.sn].forEach(key => {
      const normalized = compactId(key);
      if (normalized) map[normalized] = userId;
    });
  });
  return map;
}

function assertConfig() {
  if (!polarisUrl) throw new Error('POLARIS_PUSH_URL is required.');
  if (!token || token.includes('replace-with')) throw new Error('ZKTECO_PUSH_TOKEN is required.');
  if (!deviceName || deviceName.includes('your-device')) throw new Error('ZKTECO_DEVICE_NAME is required.');
  if (!deviceIp || deviceIp.includes('your-zkteco')) throw new Error('ZKTECO_DEVICE_IP is required.');
}

async function pullDevice() {
  const zk = new ZKLib(deviceIp, devicePort, connectTimeout, commandTimeout);
  try {
    await zk.createSocket();
    let userIdMap = {};
    try {
      userIdMap = buildUserIdMap(await zk.getUsers());
    } catch (err) {
      console.warn(`User map warning: ${err.message}`);
    }
    const logs = rowsFromResult(await zk.getAttendances());
    return { logs, userIdMap };
  } finally {
    if (typeof zk.disconnect === 'function') await zk.disconnect().catch(() => {});
  }
}

async function pushToPolaris(payload) {
  const response = await fetch(`${polarisUrl}/api/zkteco/push`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Polaris-Bridge-Token': token
    },
    body: JSON.stringify(payload)
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || `Polaris returned HTTP ${response.status}`);
  return body;
}

async function syncOnce() {
  assertConfig();
  const { logs, userIdMap } = await pullDevice();
  const result = await pushToPolaris({
    deviceName,
    ip: deviceIp,
    port: devicePort,
    logs,
    userIdMap
  });
  console.log(
    new Date().toLocaleString(),
    `device=${deviceName}`,
    `read=${logs.length}`,
    `imported=${result.imported || 0}`,
    `duplicates=${result.duplicates || 0}`,
    `latest=${result.latestPunchTime || 'none'}`
  );
}

async function main() {
  const once = process.argv.includes('--once');
  await syncOnce();
  if (once) return;
  setInterval(() => {
    syncOnce().catch(err => console.error(new Date().toLocaleString(), err.message));
  }, intervalSeconds * 1000);
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
