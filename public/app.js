'use strict';

const alertBody = document.getElementById('alert-body');
const eventBody = document.getElementById('event-body');
const sourceBody = document.getElementById('source-body');
const eventCount = document.getElementById('event-count');
const alertCount = document.getElementById('alert-count');
const highCount = document.getElementById('high-count');
const ruleCount = document.getElementById('rule-count');
const queueStatus = document.getElementById('queue-status');
const refreshButton = document.getElementById('refresh-button');
const collectButton = document.getElementById('collect-button');

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function detailFor(event) {
  if (event.http && event.http.path) {
    return `${event.http.method || 'GET'} ${event.http.path} → ${event.http.status ?? ''}`;
  }
  if (event.dns && event.dns.question) return event.dns.question;
  if (event.service && event.service.name) return `${event.service.name} from ${event.service.path || '-'}`;
  if (event.process && event.process.command_line) return event.process.command_line;
  return event.raw || '';
}

function renderAlerts(alerts) {
  if (!alerts.length) {
    alertBody.innerHTML = '<tr><td colspan="6" class="empty">No alerts in the queue.</td></tr>';
    queueStatus.textContent = 'Queue clear';
    return;
  }

  queueStatus.textContent = `${alerts.length} alert${alerts.length === 1 ? '' : 's'} waiting`;
  alertBody.innerHTML = alerts.map((alert) => `
    <tr>
      <td class="mono">${escapeHtml(alert.timestamp)}</td>
      <td><span class="severity ${escapeHtml(alert.severity)}">${escapeHtml(alert.severity)}</span></td>
      <td class="mono">${escapeHtml(alert.ruleId)}<small>${escapeHtml((alert.mitre || []).join(', '))}</small></td>
      <td><strong>${escapeHtml(alert.title)}</strong><small>${escapeHtml(alert.summary)}</small></td>
      <td>${escapeHtml(alert.group)}</td>
      <td class="mono">${alert.eventCount} event${alert.eventCount === 1 ? '' : 's'}<small>${escapeHtml((alert.evidence || []).join(', '))}</small></td>
    </tr>
  `).join('');
}

function renderEvents(events) {
  if (!events.length) {
    eventBody.innerHTML = '<tr><td colspan="7" class="empty">No events collected yet. Run a collection pass.</td></tr>';
    return;
  }

  eventBody.innerHTML = events.map((event) => `
    <tr>
      <td class="mono">${escapeHtml(event.id)}</td>
      <td class="mono">${escapeHtml(event.timestamp)}</td>
      <td>${escapeHtml(event.source)}</td>
      <td>${escapeHtml(event.event && event.event.action)}</td>
      <td>${escapeHtml(event.user && event.user.name) || '-'}</td>
      <td class="mono">${escapeHtml(event.source_ip) || '-'}</td>
      <td class="mono detail">${escapeHtml(detailFor(event))}</td>
    </tr>
  `).join('');
}

function renderSources(sources) {
  sourceBody.innerHTML = sources.map((source) => `
    <tr>
      <td class="mono">${escapeHtml(source.id)}</td>
      <td>${escapeHtml(source.type)}</td>
      <td>${source.enabled ? 'yes' : 'no'}</td>
      <td class="mono">${escapeHtml(source.path || source.channel || '-')}</td>
      <td>${escapeHtml(source.note || '-')}</td>
    </tr>
  `).join('');
}

async function loadData(options = {}) {
  refreshButton.disabled = true;
  collectButton.disabled = true;
  queueStatus.textContent = options.collect ? 'Collecting logs…' : 'Loading…';

  try {
    let collection = null;
    if (options.collect) {
      collection = await fetch('/api/collect', { method: 'POST' }).then((response) => response.json());
    }

    const [alerts, events, summary, sources] = await Promise.all([
      fetch('/api/alerts').then((response) => response.json()),
      fetch('/api/events?limit=200').then((response) => response.json()),
      fetch('/api/summary').then((response) => response.json()),
      fetch('/api/sources').then((response) => response.json())
    ]);

    renderAlerts(alerts);
    renderEvents(events);
    renderSources(sources);
    eventCount.textContent = summary.events;
    alertCount.textContent = summary.alerts;
    highCount.textContent = summary.bySeverity.high + summary.bySeverity.critical;
    ruleCount.textContent = summary.rules;

    if (collection) {
      const suffix = collection.errors.length ? ` ${collection.errors.length} warning(s).` : '';
      queueStatus.textContent = `Collected ${collection.collected} record(s); ${collection.addedAlerts} new alert(s).${suffix}`;
    }
  } catch (error) {
    queueStatus.textContent = `Unable to load data: ${error.message}`;
    alertBody.innerHTML = `<tr><td colspan="6" class="empty">${escapeHtml(error.message)}</td></tr>`;
  } finally {
    refreshButton.disabled = false;
    collectButton.disabled = false;
  }
}

refreshButton.addEventListener('click', () => loadData());
collectButton.addEventListener('click', () => loadData({ collect: true }));

loadData();
