const { pool } = require('../config/database')



const esIdValido = valor => Number.isInteger(Number(valor)) && Number(valor) > 0

const respuestaError = (res, status, mensaje) => res.status(status).json({ ok: false, mensaje })

// Convierte errores de MySQL en respuestas HTTP entendibles
const manejarError = (res, error) => {
  switch (error.code) {
    case 'ER_DUP_ENTRY':
      return respuestaError(res, 409, 'El trabajador ya votó en este proceso.')
    case 'ER_NO_REFERENCED_ROW_2':
      return respuestaError(res, 400, 'Referencia inválida: el registro relacionado no existe.')
    default:
      console.error(error)
      return respuestaError(res, 500, 'Error interno del servidor.')
  }
}

// Captura errores async en un solo lugar
const envolver = handler => async (req, res) => {
  try {
    await handler(req, res)
  } catch (error) {
    manejarError(res, error)
  }
}

const validarId = (req, res) => {
  if (!esIdValido(req.params.id)) {
    respuestaError(res, 400, 'El id debe ser un número entero positivo.')
    return false
  }
  return true
}



const listarProcesos = envolver(async (req, res) => {
  const [filas] = await pool.query('SELECT * FROM procesos ORDER BY fecha_votacion DESC, id DESC')
  res.json({ ok: true, data: filas })
})

const obtenerProceso = envolver(async (req, res) => {
  if (!validarId(req, res)) return
  const [filas] = await pool.query('SELECT * FROM procesos WHERE id = ?', [req.params.id])
  if (filas.length === 0) return respuestaError(res, 404, 'Proceso no encontrado.')
  res.json({ ok: true, data: filas[0] })
})


/* TRABAJADORES*/


const listarTrabajadores = envolver(async (req, res) => {
  const [filas] = await pool.query('SELECT * FROM trabajadores ORDER BY apellidos, nombres')
  res.json({ ok: true, data: filas })
})

const obtenerTrabajador = envolver(async (req, res) => {
  if (!validarId(req, res)) return
  const [filas] = await pool.query('SELECT * FROM trabajadores WHERE id = ?', [req.params.id])
  if (filas.length === 0) return respuestaError(res, 404, 'Trabajador no encontrado.')
  res.json({ ok: true, data: filas[0] })
})


/* CANDIDATOS*/

const listarCandidatos = envolver(async (req, res) => {
  const params = []
  let where = ''
  if (req.query.id_proceso !== undefined) {
    if (!esIdValido(req.query.id_proceso)) return respuestaError(res, 400, 'id_proceso inválido.')
    where = 'WHERE c.id_proceso = ?'
    params.push(req.query.id_proceso)
  }
  const [filas] = await pool.query(
    `SELECT c.*, p.nombre AS proceso
       FROM candidatos c
       INNER JOIN procesos p ON p.id = c.id_proceso
       ${where}
      ORDER BY c.id_proceso, c.id`,
    params
  )
  res.json({ ok: true, data: filas })
})

// Candidato con sus propuestas
const obtenerCandidato = envolver(async (req, res) => {
  if (!validarId(req, res)) return
  const [filas] = await pool.query(
    `SELECT c.*, p.nombre AS proceso
       FROM candidatos c
       INNER JOIN procesos p ON p.id = c.id_proceso
      WHERE c.id = ?`,
    [req.params.id]
  )
  if (filas.length === 0) return respuestaError(res, 404, 'Candidato no encontrado.')

  const [propuestas] = await pool.query(
    'SELECT id, descripcion FROM propuestas WHERE id_candidato = ? ORDER BY id',
    [req.params.id]
  )
  res.json({ ok: true, data: { ...filas[0], propuestas } })
})


/* PROPUESTAS*/


const listarPropuestas = envolver(async (req, res) => {
  const params = []
  let where = ''
  if (req.query.id_candidato !== undefined) {
    if (!esIdValido(req.query.id_candidato)) return respuestaError(res, 400, 'id_candidato inválido.')
    where = 'WHERE pr.id_candidato = ?'
    params.push(req.query.id_candidato)
  }
  const [filas] = await pool.query(
    `SELECT pr.*, c.nombres AS candidato
       FROM propuestas pr
       INNER JOIN candidatos c ON c.id = pr.id_candidato
       ${where}
      ORDER BY pr.id_candidato, pr.id`,
    params
  )
  res.json({ ok: true, data: filas })
})


/* SUFRAGIOS */


const listarSufragios = envolver(async (req, res) => {
  const condiciones = []
  const params = []
  for (const campo of ['id_proceso', 'id_trabajador']) {
    if (req.query[campo] !== undefined) {
      if (!esIdValido(req.query[campo])) return respuestaError(res, 400, `${campo} inválido.`)
      condiciones.push(`s.${campo} = ?`)
      params.push(req.query[campo])
    }
  }
  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : ''

  const [filas] = await pool.query(
    `SELECT s.id, s.id_proceso, p.nombre AS proceso,
            s.id_trabajador, CONCAT(t.apellidos, ', ', t.nombres) AS trabajador, t.dni,
            s.id_candidato, c.nombres AS candidato,
            s.fecha_voto
       FROM sufragios s
       INNER JOIN procesos p     ON p.id = s.id_proceso
       INNER JOIN trabajadores t ON t.id = s.id_trabajador
       INNER JOIN candidatos c   ON c.id = s.id_candidato
       ${where}
      ORDER BY s.fecha_voto DESC`,
    params
  )
  res.json({ ok: true, data: filas })
})

// Registrar un voto
const emitirSufragio = envolver(async (req, res) => {
  const { id_proceso, id_trabajador, id_candidato } = req.body

  if (![id_proceso, id_trabajador, id_candidato].every(esIdValido)) {
    return respuestaError(res, 400, 'id_proceso, id_trabajador e id_candidato son obligatorios y deben ser enteros positivos.')
  }

  // 1. El proceso debe existir
  const [procesos] = await pool.query(
    'SELECT estado FROM procesos WHERE id = ?',
    [id_proceso]
  )
  if (procesos.length === 0) return respuestaError(res, 404, 'Proceso no encontrado.')
  if (procesos[0].estado !== 'HABILITADO') return respuestaError(res, 403, 'El proceso no está habilitado para votar.')

  // 2. El trabajador debe existir
  const [trabajadores] = await pool.query('SELECT id FROM trabajadores WHERE id = ?', [id_trabajador])
  if (trabajadores.length === 0) return respuestaError(res, 404, 'Trabajador no encontrado.')

  // 3. El candidato debe pertenecer al proceso
  const [candidatos] = await pool.query(
    'SELECT id FROM candidatos WHERE id = ? AND id_proceso = ?',
    [id_candidato, id_proceso]
  )
  if (candidatos.length === 0) return respuestaError(res, 400, 'El candidato no pertenece a este proceso.')

  // 4. Un trabajador vota una sola vez por proceso
  const [yaVoto] = await pool.query(
    'SELECT id FROM sufragios WHERE id_proceso = ? AND id_trabajador = ?',
    [id_proceso, id_trabajador]
  )
  if (yaVoto.length > 0) return respuestaError(res, 409, 'El trabajador ya votó en este proceso.')

  const [r] = await pool.query(
    'INSERT INTO sufragios (id_proceso, id_trabajador, id_candidato) VALUES (?, ?, ?)',
    [id_proceso, id_trabajador, id_candidato]
  )
  res.status(201).json({ ok: true, mensaje: 'Voto registrado correctamente.', id: r.insertId })
})

/* RESULTADOS  */


// Votos por candidato de un proceso
const obtenerResultados = envolver(async (req, res) => {
  const id = req.params.idProceso
  if (!esIdValido(id)) return respuestaError(res, 400, 'El id del proceso debe ser un número entero positivo.')

  const [procesos] = await pool.query('SELECT id, nombre, estado, fecha_votacion FROM procesos WHERE id = ?', [id])
  if (procesos.length === 0) return respuestaError(res, 404, 'Proceso no encontrado.')

  const [candidatos] = await pool.query(
    `SELECT c.id AS id_candidato, c.nombres, c.slogan, COUNT(s.id) AS votos
       FROM candidatos c
       LEFT JOIN sufragios s ON s.id_candidato = c.id AND s.id_proceso = c.id_proceso
      WHERE c.id_proceso = ?
      GROUP BY c.id, c.nombres, c.slogan
      ORDER BY votos DESC, c.nombres`,
    [id]
  )
  const [[{ total_trabajadores }]] = await pool.query('SELECT COUNT(*) AS total_trabajadores FROM trabajadores')

  const totalVotos = candidatos.reduce((acc, c) => acc + Number(c.votos), 0)
  const resultados = candidatos.map(c => ({
    ...c,
    votos: Number(c.votos),
    porcentaje: totalVotos > 0 ? Number(((c.votos / totalVotos) * 100).toFixed(2)) : 0
  }))

  res.json({
    ok: true,
    data: {
      proceso: procesos[0],
      total_votos: totalVotos,
      total_trabajadores: Number(total_trabajadores),
      participacion: total_trabajadores > 0
        ? Number(((totalVotos / total_trabajadores) * 100).toFixed(2))
        : 0,
      resultados
    }
  })
})

module.exports = {
  listarProcesos, obtenerProceso,
  listarTrabajadores, obtenerTrabajador,
  listarCandidatos, obtenerCandidato,
  listarPropuestas,
  listarSufragios, emitirSufragio,
  obtenerResultados
}