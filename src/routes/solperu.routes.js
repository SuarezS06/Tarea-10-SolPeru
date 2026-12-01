const { Router } = require('express')
const controller = require('../controllers/solperu.controller')

const router = Router()

// PROCESOS
router.get('/procesos', controller.listarProcesos)
router.get('/procesos/:id', controller.obtenerProceso)

// TRABAJADORES
router.get('/trabajadores', controller.listarTrabajadores)
router.get('/trabajadores/:id', controller.obtenerTrabajador)

// CANDIDATOS 
router.get('/candidatos', controller.listarCandidatos)
router.get('/candidatos/:id', controller.obtenerCandidato)

// PROPUESTAS  
router.get('/propuestas', controller.listarPropuestas)

// SUFRAGIOS  
router.get('/sufragios', controller.listarSufragios)
router.post('/sufragios', controller.emitirSufragio)

// RESULTADOS
router.get('/resultados/:idProceso', controller.obtenerResultados)

module.exports = router
