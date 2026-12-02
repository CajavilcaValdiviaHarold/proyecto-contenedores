const $ = (id) => document.getElementById(id);
let rows = [];
let lastResponse = '';
let busy = false;
function message(text, type = '') {
  $('form-message').textContent = text;
  $('form-message').className = `form-message ${type}`;
}
function setBusy(value) {
  busy = value;
  ['create', 'refresh', 'health'].forEach(id => $(id).disabled = value);
}
function renderRows() {
  $('count').textContent = rows.length;
  $('tasks').replaceChildren();
  if (!rows.length) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = 'Todavía no hay tareas. Crea la primera para comenzar.';
    $('tasks').append(empty);
  }
  [...rows].sort((a, b) => b.id - a.id).forEach(task => {
    const row = document.createElement('div');
    row.className = 'task-row';
    const id = document.createElement('span');
    id.className = 'task-id';
    id.textContent = String(task.id).padStart(3, '0');
    const title = document.createElement('span');
    title.className = 'task-title';
    title.textContent = task.titulo;
    row.append(id, title);
    $('tasks').append(row);
  });
}
async function request(path, method = 'GET', payload) {
  $('method').textContent = method;
  $('path').textContent = path;
  $('http-status').textContent = 'En curso';
  $('http-status').className = 'http-status';
  $('duration').textContent = '—';
  $('response').textContent = 'Esperando respuesta…';
  $('copy').disabled = true;
  const start = performance.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(path, {
      method, signal: controller.signal,
      headers: payload ? {'Content-Type': 'application/json'} : {},
      body: payload ? JSON.stringify(payload) : undefined,
    });
    const text = await response.text();
    let data;
    try { data = JSON.parse(text); }
    catch { throw new Error('El servidor no devolvió JSON. Comprueba el estado del servicio.'); }
    lastResponse = JSON.stringify(data, null, 2);
    $('response').textContent = lastResponse;
    $('http-status').textContent = `${response.status} ${response.statusText}`.trim();
    $('http-status').className = `http-status ${response.ok ? 'ok' : 'error'}`;
    $('duration').textContent = `${Math.round(performance.now() - start)} ms`;
    $('copy').disabled = false;
    $('response-note').textContent = 'Respuesta recibida a las ' + new Date().toLocaleTimeString('es-PE');
    if (!response.ok) {
      const error = new Error(data.error || 'No se pudo completar la solicitud.');
      error.serverResponse = true;
      throw error;
    }
    return data;
  } catch (error) {
    if (!error.serverResponse) {
      lastResponse = '';
      $('response').textContent = error.name === 'AbortError' ? 'Se agotó el tiempo de espera. Intenta nuevamente.' : error.message;
      $('http-status').textContent = 'Sin respuesta JSON';
      $('http-status').className = 'http-status error';
      $('duration').textContent = `${Math.round(performance.now() - start)} ms`;
      $('response-note').textContent = 'No se recibió una respuesta JSON válida del servidor.';
    }
    throw error;
  } finally { clearTimeout(timeout); }
}
async function refresh() {
  if (busy) return;
  setBusy(true);
  try {
    rows = await request('/tareas');
    renderRows();
    $('updated').textContent = 'Consultado a las ' + new Date().toLocaleTimeString('es-PE');
  } catch {
    message('No se pudo actualizar la lista. Intenta nuevamente.', 'error');
    if ($('count').textContent === '—') $('tasks').textContent = 'No se pudieron cargar las tareas.';
  } finally { setBusy(false); }
}
$('task-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (busy) return;
  const titulo = $('title').value.trim();
  if (!titulo) { message('Escribe un título para la tarea.', 'error'); $('title').focus(); return; }
  setBusy(true);
  $('create').textContent = 'Guardando…';
  try {
    const task = await request('/tareas', 'POST', {titulo});
    rows.push(task);
    renderRows();
    $('title').value = '';
    $('updated').textContent = 'Último registro a las ' + new Date().toLocaleTimeString('es-PE');
    message(`Tarea ${task.id} registrada correctamente.`, 'success');
    $('title').focus();
  } catch (error) { message(error.name === 'AbortError' ? 'Tiempo de espera agotado. Actualiza la lista antes de reintentar.' : error.message, 'error'); }
  finally { setBusy(false); $('create').textContent = 'Crear tarea'; }
});
$('refresh').addEventListener('click', refresh);
$('health').addEventListener('click', async () => {
  if (busy) return;
  setBusy(true);
  try { await request('/health'); }
  catch { message('No se pudo comprobar el servicio. Revisa la respuesta.', 'error'); }
  finally { setBusy(false); }
});
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(lastResponse); $('response-note').textContent = 'JSON copiado al portapapeles.'; }
  catch { $('response-note').textContent = 'Selecciona el JSON para copiarlo manualmente.'; }
});
refresh();
