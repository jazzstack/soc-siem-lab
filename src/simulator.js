'use strict';

const BASE_TIME = Date.parse('2026-12-16T10:00:00Z');

function at(minutes, seconds = 0) {
  return new Date(BASE_TIME + (minutes * 60 + seconds) * 1000).toISOString();
}

function linuxAuth(timestamp, user, ip, outcome) {
  const action = outcome === 'success' ? 'Accepted' : 'Failed';
  return {
    timestamp,
    source: 'linux-auth',
    tags: ['ssh', outcome === 'success' ? 'benign' : 'brute-force'],
    raw: `Dec 16 10:${String(new Date(timestamp).getUTCMinutes()).padStart(2, '0')}:${String(new Date(timestamp).getUTCSeconds()).padStart(2, '0')} soc-lab sshd[1841]: ${action} password for ${user} from ${ip} port 54321 ssh2`
  };
}

function sysmonProcess(timestamp, commandLine, parent, label) {
  return {
    timestamp,
    source: 'windows-sysmon',
    tags: ['process', label],
    raw: JSON.stringify({
      event_id: 1,
      image: 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe',
      command_line: commandLine,
      parent_image: parent
    })
  };
}

function sysmonService(timestamp, name, path, label) {
  return {
    timestamp,
    source: 'windows-sysmon',
    tags: ['service', label],
    raw: JSON.stringify({
      event_id: 6,
      service_name: name,
      service_path: path,
      image: 'C:\\Windows\\System32\\services.exe'
    })
  };
}

function webRequest(timestamp, ip, path, status, userAgent, label) {
  return {
    timestamp,
    source: 'web',
    tags: ['http', label],
    raw: `${ip} - - [16/Dec/2026:10:${String(new Date(timestamp).getUTCMinutes()).padStart(2, '0')}:${String(new Date(timestamp).getUTCSeconds()).padStart(2, '0')} +0000] "GET ${path} HTTP/1.1" ${status} 232 "-" "${userAgent}"`
  };
}

function dnsQuery(timestamp, ip, query, label) {
  return {
    timestamp,
    source: 'dns',
    tags: ['dns', label],
    raw: JSON.stringify({ client: ip, query, response: 'NOERROR' })
  };
}

function scenarioBruteForce() {
  const events = [];
  for (let i = 0; i < 6; i += 1) {
    events.push(linuxAuth(at(i), 'admin', '10.42.0.9', 'failure'));
  }
  events.push(linuxAuth(at(6), 'alice', '10.42.0.12', 'success'));
  return events;
}

function scenarioEncodedPowerShell() {
  return [
    sysmonProcess(
      at(8),
      'powershell.exe -enc SGVsbG8gZnJvbSB0aGUgbGFiIQ==',
      'C:\\Windows\\explorer.exe',
      'suspicious-process'
    ),
    sysmonProcess(
      at(9),
      'powershell.exe -File C:\\Scripts\\inventory.ps1',
      'C:\\Windows\\explorer.exe',
      'benign'
    )
  ];
}

function scenarioSuspiciousService() {
  return [
    sysmonService(at(10), 'UpdateSvc', 'C:\\AppData\\Local\\Temp\\updater.exe', 'suspicious-service'),
    sysmonService(at(11), 'InventoryAgent', 'C:\\Program Files\\Inventory Agent\\agent.exe', 'benign')
  ];
}

function scenarioWebScan() {
  const events = [];
  const paths = ['/admin', '/.env', '/wp-login.php', '/phpinfo.php', '/.git/config', '/console', '/backup.zip', '/actuator/env', '/xmlrpc.php', '/shell'];
  paths.forEach((path, index) => {
    events.push(webRequest(at(12, index * 5), '10.42.0.44', path, 404, 'lab-scanner/1.0', 'web-scan'));
  });
  events.push(webRequest(at(13), '10.42.0.12', '/', 200, 'Mozilla/5.0', 'benign'));
  return events;
}

function scenarioBadDns() {
  return [
    dnsQuery(at(14), '10.42.0.20', 'beacon.testlab.local', 'suspicious-dns'),
    dnsQuery(at(15), '10.42.0.21', 'updates.example.test', 'benign')
  ];
}

function generateEvents() {
  const records = [
    ...scenarioBruteForce(),
    ...scenarioEncodedPowerShell(),
    ...scenarioSuspiciousService(),
    ...scenarioWebScan(),
    ...scenarioBadDns()
  ];

  return records
    .map((record, index) => ({ id: `evt-${String(index + 1).padStart(4, '0')}`, ...record }))
    .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
}

module.exports = { generateEvents, BASE_TIME };
