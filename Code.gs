/**
 * API del tablero de postulaciones (Radar_Postulaciones)
 * ------------------------------------------------------
 * Pegar este archivo en Extensiones > Apps Script de la planilla.
 * Todo pasa por POST con un cuerpo JSON:
 *   { "clave": "...", "accion": "leer" }
 *   { "clave": "...", "accion": "actualizar", "id": "20261217-01",
 *     "cambios": { "Estado": "Hay fit", "Notas": "..." } }
 *
 * La clave NO está en este código: vive en las Propiedades del script
 * (Configuración del proyecto > Propiedades de la secuencia de comandos > CLAVE).
 * Se manda en el cuerpo del POST (no en la URL) para que no quede en historiales ni registros.
 */

const HOJA = 'Pipeline';
const HOJA_LISTAS = 'Listas';
const COL_ID = 'ID';
const COL_ACTUALIZACION = 'Última actualización';

// Únicas columnas que el tablero puede escribir. Las fórmulas (Días restantes, Fit total) no se tocan.
const EDITABLES = ['Estado', 'Líder técnico', 'Próximo paso', 'Responsable', 'Notas'];

// Campos cuyo valor tiene que coincidir con la pestaña Listas (columna con el mismo nombre).
const CON_LISTA = ['Estado', 'Líder técnico'];

const MAX_TEXTO = 5000;

/* ---------- Puntos de entrada ---------- */

function doGet() {
  return json_({ ok: true, mensaje: 'API del tablero activa. Las consultas se hacen por POST con clave.' });
}

function doPost(e) {
  let req;
  try {
    req = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: 'Solicitud inválida.' });
  }

  if (!claveValida_(req.clave)) {
    Utilities.sleep(1500); // frena intentos de adivinar la clave
    return json_({ ok: false, codigo: 'CLAVE', error: 'Clave incorrecta.' });
  }

  try {
    if (req.accion === 'leer') return json_(leer_());
    if (req.accion === 'actualizar') return json_(actualizar_(req.id, req.cambios));
    return json_({ ok: false, error: 'Acción desconocida.' });
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) });
  }
}

/* ---------- Leer ---------- */

function leer_() {
  const ss = SpreadsheetApp.getActive();
  const tz = ss.getSpreadsheetTimeZone();
  const sh = hoja_(ss);
  const datos = sh.getDataRange().getValues();
  const enc = datos[0].map(h => String(h).trim());
  const iId = enc.indexOf(COL_ID);

  const filas = [];
  for (let r = 1; r < datos.length; r++) {
    if (!String(datos[r][iId]).trim()) continue; // filas vacías
    filas.push(filaAObjeto_(enc, datos[r], tz));
  }

  return {
    ok: true,
    filas: filas,
    listas: listas_(ss),
    generado: Utilities.formatDate(new Date(), tz, "yyyy-MM-dd'T'HH:mm:ss")
  };
}

/* ---------- Actualizar ---------- */

function actualizar_(id, cambios) {
  id = String(id || '').trim();
  if (!id) throw new Error('Falta el ID del llamado.');
  if (!cambios || typeof cambios !== 'object' || !Object.keys(cambios).length) {
    throw new Error('No hay cambios para guardar.');
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(20000); // evita que dos ediciones simultáneas se pisen

  try {
    const ss = SpreadsheetApp.getActive();
    const tz = ss.getSpreadsheetTimeZone();
    const sh = hoja_(ss);
    const ultimaCol = sh.getLastColumn();
    const enc = sh.getRange(1, 1, 1, ultimaCol).getValues()[0].map(h => String(h).trim());

    const iId = enc.indexOf(COL_ID);
    if (iId < 0) throw new Error('No encuentro la columna "' + COL_ID + '".');

    const n = sh.getLastRow() - 1;
    if (n < 1) throw new Error('El Pipeline está vacío.');
    const ids = sh.getRange(2, iId + 1, n, 1).getValues();
    let fila = -1;
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]).trim() === id) { fila = i + 2; break; }
    }
    if (fila < 0) throw new Error('No encontré el llamado ' + id + '.');

    const listas = listas_(ss);

    // 1) Validar todo antes de escribir nada.
    const aEscribir = [];
    Object.keys(cambios).forEach(campo => {
      if (EDITABLES.indexOf(campo) < 0) throw new Error('El campo "' + campo + '" no se puede editar desde el tablero.');
      const col = enc.indexOf(campo);
      if (col < 0) throw new Error('No encuentro la columna "' + campo + '".');

      let valor = cambios[campo] == null ? '' : String(cambios[campo]).trim();
      if (valor.length > MAX_TEXTO) valor = valor.slice(0, MAX_TEXTO);

      if (CON_LISTA.indexOf(campo) >= 0 && valor !== '') {
        const permitidos = listas[campo] || [];
        if (permitidos.length && permitidos.indexOf(valor) < 0) {
          throw new Error('"' + valor + '" no es un valor válido para ' + campo + '.');
        }
      }
      aEscribir.push({ col: col + 1, valor: textoSeguro_(valor) });
    });

    // 2) Escribir.
    aEscribir.forEach(c => sh.getRange(fila, c.col).setValue(c.valor));

    const iAct = enc.indexOf(COL_ACTUALIZACION);
    if (iAct >= 0) sh.getRange(fila, iAct + 1).setValue(new Date());

    SpreadsheetApp.flush();

    const actualizada = sh.getRange(fila, 1, 1, ultimaCol).getValues()[0];
    return { ok: true, fila: filaAObjeto_(enc, actualizada, tz) };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Utilidades ---------- */

function hoja_(ss) {
  const sh = ss.getSheetByName(HOJA);
  if (!sh) throw new Error('No encuentro la pestaña "' + HOJA + '".');
  return sh;
}

function filaAObjeto_(enc, fila, tz) {
  const o = {};
  enc.forEach((h, i) => {
    if (!h) return;
    const v = fila[i];
    o[h] = v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : v;
  });
  return o;
}

function listas_(ss) {
  const sh = ss.getSheetByName(HOJA_LISTAS);
  if (!sh) return {};
  const d = sh.getDataRange().getDisplayValues();
  const out = {};
  d[0].forEach((h, c) => {
    h = String(h).trim();
    if (!h) return;
    out[h] = d.slice(1).map(r => String(r[c] || '').trim()).filter(Boolean);
  });
  return out;
}

// Evita que un texto que empieza con = + - @ se interprete como fórmula.
function textoSeguro_(v) {
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function claveValida_(c) {
  const k = PropertiesService.getScriptProperties().getProperty('CLAVE');
  if (!k || typeof c !== 'string' || c.length !== k.length) return false;
  let d = 0;
  for (let i = 0; i < k.length; i++) d |= k.charCodeAt(i) ^ c.charCodeAt(i);
  return d === 0;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- Para ejecutar a mano una sola vez ---------- */

/**
 * Genera una clave aleatoria, la guarda en las Propiedades del script y la muestra en el registro.
 * Ejecutala desde el editor (menú de funciones > crearClave > Ejecutar) y copiá la clave del
 * "Registro de ejecución". Si la volvés a ejecutar, la clave anterior deja de servir.
 */
function crearClave() {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid() + Date.now());
  let clave = '';
  for (let i = 0; i < 24; i++) clave += letras.charAt((bytes[i] + 256) % letras.length);
  PropertiesService.getScriptProperties().setProperty('CLAVE', clave);
  Logger.log('Clave del tablero (copiala y guardala en un lugar seguro): ' + clave);
}

/** Prueba rápida desde el editor: debería mostrar cuántos llamados hay. */
function probarLectura() {
  const r = leer_();
  Logger.log('Llamados leídos: ' + r.filas.length);
  Logger.log('Estados: ' + (r.listas['Estado'] || []).join(' | '));
}
