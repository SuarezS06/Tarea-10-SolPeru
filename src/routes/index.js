const { Router } = require('express')
const solperuRoutes = require('./solperu.routes')

const router = Router()

// Verificación rápida: GET /solperu/estado
router.get('/estado', (req, res) => {
  res.json({ ok: true, mensaje: 'API SolPeru funcionando' })
})

// Rutas del sistema de elecciones
router.use('/', solperuRoutes)

// Cualquier otra ruta bajo /estado
router.use((req, res) => {
  res.status(404).json({ ok: false, mensaje: `Ruta no encontrada: ${req.method} ${req.originalUrl}` })
})

module.exports = router