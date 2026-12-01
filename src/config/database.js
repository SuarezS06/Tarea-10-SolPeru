const mysql = require('mysql2/promise') //Accediendo módulo conexión
const { db } = require('./env') //Leer y validar los parámetros de conexión

//Gestiona la conexión al SERVER y a la BD
const pool = mysql.createPool({
  host: db.host,
  port: db.port,
  user: db.user, 
  password: db.password,
  database: db.database,
  waitForConnections: true,
  connectionLimit: db.connectionLimit,
  queueLimit: 0
})


//verificar la conexión
const probarConexion = async() => {
  const conexion = await pool.getConnection()
  await conexion.ping()//test
  conexion.release()//Desconexión
}


module.exports = { pool, probarConexion}