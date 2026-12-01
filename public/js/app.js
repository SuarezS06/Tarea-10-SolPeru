/* SOLPERU - Frontend
 * Cada HTML tiene <body data-page="..."> y este archivo carga el módulo
 * correspondiente dentro de <section id="workspace">.
 */
(() => {
  'use strict';

  const API = '/solperu';

  /* ---------- Utilidades ---------- */

  const esc = v =>
    String(v ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));

  async function api(ruta, opciones) {
    const res = await fetch(API + ruta, opciones);
    let json = null;
    try { json = await res.json(); } catch { /* respuesta sin JSON */ }
    if (!res.ok || !json || json.ok === false) {
      throw new Error((json && json.mensaje) || `Error ${res.status} al llamar a ${ruta}`);
    }
    return json.data !== undefined ? json.data : json;
  }

  // 'YYYY-MM-DD' -> 'DD/MM/YYYY' (también acepta fechas ISO)
  function fmtFecha(v) {
    if (!v) return '-';
    const s = String(v);
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return `${m[3]}/${m[2]}/${m[1]}`;
    const d = new Date(s);
    return isNaN(d) ? esc(s) : d.toLocaleDateString('es-PE');
  }

  // 'YYYY-MM-DD HH:MM:SS' -> 'DD/MM/YYYY HH:MM'
  function fmtFechaHora(v) {
    if (!v) return '-';
    const s = String(v);
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    if (m && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(s)) return `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}`;
    const d = new Date(s);
    return isNaN(d) ? esc(s) : d.toLocaleString('es-PE');
  }

  const fmtHora = v => (v ? String(v).slice(0, 5) : '-');

  const tagEstado = estado =>
    `<span class="tag ${estado === 'HABILITADO' ? 'on' : 'off'}">${esc(estado)}</span>`;

  function tabla(columnas, filas, vacio = 'No hay registros.') {
    const cuerpo = filas.length
      ? filas.join('')
      : `<tr><td class="empty" colspan="${columnas.length}">${esc(vacio)}</td></tr>`;
    return `<div class="table-wrap"><table>
      <thead><tr>${columnas.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${cuerpo}</tbody></table></div>`;
  }

  const opciones = (lista, valor, texto, seleccionado) =>
    lista.map(x =>
      `<option value="${esc(x[valor])}"${String(x[valor]) === String(seleccionado) ? ' selected' : ''}>${esc(typeof texto === 'function' ? texto(x) : x[texto])}</option>`
    ).join('');

  function aviso(el, tipo, mensaje) {
    el.className = `notice ${tipo} show`;
    el.textContent = mensaje;
  }

  /* ---------- Módulos ---------- */

  async function moduloProcesos(ws) {
    const procesos = await api('/procesos');
    ws.innerHTML = `<h2>Procesos registrados (${procesos.length})</h2>` + tabla(
      ['ID', 'Nombre', 'Objetivo', 'Fecha', 'Horario', 'Estado'],
      procesos.map(p => `<tr>
        <td>${p.id}</td>
        <td><strong>${esc(p.nombre)}</strong></td>
        <td>${esc(p.objetivo)}</td>
        <td>${fmtFecha(p.fecha_votacion)}</td>
        <td>${fmtHora(p.hora_inicio)} - ${fmtHora(p.hora_fin)}</td>
        <td>${tagEstado(p.estado)}</td>
      </tr>`)
    );
  }

  async function moduloTrabajadores(ws) {
    const trabajadores = await api('/trabajadores');

    ws.innerHTML = `
      <h2>Padrón electoral (<span id="contador">${trabajadores.length}</span>)</h2>
      <div class="field" style="margin-bottom:14px">
        <label for="buscar">Buscar por DNI, apellidos o nombres</label>
        <input id="buscar" type="search" placeholder="Ej: 45829163 o Garcia">
      </div>
      <div id="lista"></div>`;

    const pintar = () => {
      const q = $('#buscar').value.trim().toLowerCase();
      const filtrados = trabajadores.filter(t =>
        `${t.dni} ${t.apellidos} ${t.nombres}`.toLowerCase().includes(q));
      $('#contador').textContent = filtrados.length;
      $('#lista').innerHTML = tabla(
        ['ID', 'DNI', 'Apellidos', 'Nombres', 'Género', 'Nacimiento', 'Contrato'],
        filtrados.map(t => `<tr>
          <td>${t.id}</td>
          <td>${esc(t.dni)}</td>
          <td>${esc(t.apellidos)}</td>
          <td>${esc(t.nombres)}</td>
          <td>${esc(t.genero)}</td>
          <td>${fmtFecha(t.fecha_nacimiento)}</td>
          <td><span class="tag">${esc(t.tipo_contrato)}</span></td>
        </tr>`),
        'Ningún trabajador coincide con la búsqueda.'
      );
    };
    $('#buscar').addEventListener('input', pintar);
    pintar();
  }

  async function moduloCandidatos(ws) {
    const procesos = await api('/procesos');
    ws.innerHTML = `
      <h2>Candidatos</h2>
      <div class="field" style="margin-bottom:14px">
        <label for="fProceso">Proceso electoral</label>
        <select id="fProceso">
          <option value="">Todos los procesos</option>
          ${opciones(procesos, 'id', 'nombre')}
        </select>
      </div>
      <div id="lista"></div>`;

    const cargar = async () => {
      const id = $('#fProceso').value;
      const candidatos = await api('/candidatos' + (id ? `?id_proceso=${encodeURIComponent(id)}` : ''));
      $('#lista').innerHTML = tabla(
        ['ID', 'Candidato', 'Lema', 'Proceso', ''],
        candidatos.map(c => `<tr>
          <td>${c.id}</td>
          <td><strong>${esc(c.nombres)}</strong></td>
          <td>${esc(c.slogan)}</td>
          <td>${esc(c.proceso)}</td>
          <td><a class="btn secondary" href="propuestas.html?id_candidato=${c.id}">Ver propuestas</a></td>
        </tr>`),
        'No hay candidatos para este proceso.'
      );
    };
    $('#fProceso').addEventListener('change', () => cargar().catch(mostrarError));
    await cargar();
  }

  async function moduloPropuestas(ws) {
    const candidatos = await api('/candidatos');
    const preseleccion = new URLSearchParams(location.search).get('id_candidato') || '';

    ws.innerHTML = `
      <h2>Propuestas</h2>
      <div class="field" style="margin-bottom:14px">
        <label for="fCandidato">Candidato</label>
        <select id="fCandidato">
          <option value="">Todos los candidatos</option>
          ${opciones(candidatos, 'id', c => `${c.nombres} (${c.proceso})`, preseleccion)}
        </select>
      </div>
      <div id="lista"></div>`;

    const cargar = async () => {
      const id = $('#fCandidato').value;
      const propuestas = await api('/propuestas' + (id ? `?id_candidato=${encodeURIComponent(id)}` : ''));
      $('#lista').innerHTML = tabla(
        ['ID', 'Candidato', 'Propuesta'],
        propuestas.map(p => `<tr>
          <td>${p.id}</td>
          <td><strong>${esc(p.candidato)}</strong></td>
          <td>${esc(p.descripcion)}</td>
        </tr>`),
        'Este candidato no tiene propuestas.'
      );
    };
    $('#fCandidato').addEventListener('change', () => cargar().catch(mostrarError));
    await cargar();
  }

  async function moduloSufragios(ws) {
    const [procesos, trabajadores] = await Promise.all([api('/procesos'), api('/trabajadores')]);

    ws.innerHTML = `
      <h2>Emitir voto</h2>
      <div id="aviso" class="notice"></div>
      <div class="form-grid">
        <div class="field full">
          <label for="sProceso">Proceso electoral</label>
          <select id="sProceso">
            <option value="">Seleccione un proceso</option>
            ${opciones(procesos, 'id', p => `${p.nombre} [${p.estado}]`)}
          </select>
        </div>
        <div class="field">
          <label for="sTrabajador">Trabajador</label>
          <select id="sTrabajador">
            <option value="">Seleccione un trabajador</option>
            ${opciones(trabajadores, 'id', t => `${t.dni} - ${t.apellidos}, ${t.nombres}`)}
          </select>
        </div>
        <div class="field">
          <label for="sCandidato">Candidato</label>
          <select id="sCandidato" disabled>
            <option value="">Primero seleccione un proceso</option>
          </select>
        </div>
      </div>
      <div class="actions"><button class="btn" id="btnVotar" type="button">Registrar voto</button></div>
      <h2 style="margin-top:28px">Votos registrados</h2>
      <div id="historial"></div>`;

    const avisoEl = $('#aviso');

    $('#sProceso').addEventListener('change', async () => {
      const id = $('#sProceso').value;
      const sel = $('#sCandidato');
      if (!id) {
        sel.disabled = true;
        sel.innerHTML = '<option value="">Primero seleccione un proceso</option>';
        return;
      }
      try {
        const cands = await api(`/candidatos?id_proceso=${encodeURIComponent(id)}`);
        sel.innerHTML = '<option value="">Seleccione un candidato</option>' + opciones(cands, 'id', 'nombres');
        sel.disabled = false;
      } catch (e) {
        aviso(avisoEl, 'error', e.message);
      }
    });

    const cargarHistorial = async () => {
      const votos = await api('/sufragios');
      $('#historial').innerHTML = tabla(
        ['ID', 'Proceso', 'Trabajador', 'DNI', 'Candidato', 'Fecha'],
        votos.map(v => `<tr>
          <td>${v.id}</td>
          <td>${esc(v.proceso)}</td>
          <td>${esc(v.trabajador)}</td>
          <td>${esc(v.dni)}</td>
          <td>${esc(v.candidato)}</td>
          <td>${fmtFechaHora(v.fecha_voto)}</td>
        </tr>`),
        'Aún no se ha registrado ningún voto.'
      );
    };

    $('#btnVotar').addEventListener('click', async () => {
      const id_proceso = Number($('#sProceso').value);
      const id_trabajador = Number($('#sTrabajador').value);
      const id_candidato = Number($('#sCandidato').value);
      if (!id_proceso || !id_trabajador || !id_candidato) {
        return aviso(avisoEl, 'error', 'Seleccione proceso, trabajador y candidato.');
      }
      try {
        const r = await api('/sufragios', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id_proceso, id_trabajador, id_candidato })
        });
        aviso(avisoEl, 'ok', r.mensaje || 'Voto registrado correctamente.');
        $('#sTrabajador').value = '';
        $('#sCandidato').value = '';
        await cargarHistorial();
      } catch (e) {
        aviso(avisoEl, 'error', e.message);
      }
    });

    await cargarHistorial();
  }

  async function moduloResultados(ws) {
    const procesos = await api('/procesos');
    if (!procesos.length) {
      ws.innerHTML = '<p class="empty">No hay procesos registrados.</p>';
      return;
    }

    ws.innerHTML = `
      <h2>Resultados</h2>
      <div class="field" style="margin-bottom:14px">
        <label for="rProceso">Proceso electoral</label>
        <select id="rProceso">${opciones(procesos, 'id', 'nombre')}</select>
      </div>
      <div id="detalle"></div>`;

    const cargar = async () => {
      const r = await api(`/resultados/${encodeURIComponent($('#rProceso').value)}`);
      $('#detalle').innerHTML = `
        <div class="stats">
          <div class="stat"><strong>${r.total_votos}</strong><span>Votos emitidos</span></div>
          <div class="stat"><strong>${r.total_trabajadores}</strong><span>Trabajadores en el padrón</span></div>
          <div class="stat"><strong>${r.participacion}%</strong><span>Participación</span></div>
        </div>` + tabla(
        ['Candidato', 'Lema', 'Votos', '%', ''],
        r.resultados.map(c => `<tr>
          <td><strong>${esc(c.nombres)}</strong></td>
          <td>${esc(c.slogan)}</td>
          <td>${c.votos}</td>
          <td>${c.porcentaje}%</td>
          <td style="width:30%"><div class="bar"><span style="width:${c.porcentaje}%"></span></div></td>
        </tr>`),
        'Este proceso no tiene candidatos.'
      );
    };
    $('#rProceso').addEventListener('change', () => cargar().catch(mostrarError));
    await cargar();
  }

  /* ---------- Arranque ---------- */

  const $ = (sel, raiz = document) => raiz.querySelector(sel);

  function mostrarError(error) {
    console.error(error);
    const ws = $('#workspace');
    if (!ws) return;
    ws.innerHTML = `<div class="notice error show">No se pudo cargar el módulo: ${esc(error.message)}</div>
      <p class="muted">Verifica que el servidor esté corriendo (<code>node src/server</code>) y que la base de datos tenga datos.</p>`;
  }

  const modulos = {
    procesos: moduloProcesos,
    trabajadores: moduloTrabajadores,
    candidatos: moduloCandidatos,
    propuestas: moduloPropuestas,
    sufragios: moduloSufragios,
    resultados: moduloResultados
  };

  document.addEventListener('DOMContentLoaded', () => {
    const modulo = modulos[document.body.dataset.page];
    const ws = $('#workspace');
    if (!modulo || !ws) return; // index.html no necesita módulo
    modulo(ws).catch(mostrarError);
  });
})();