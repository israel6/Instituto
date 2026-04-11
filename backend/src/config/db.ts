import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';

// Cargar variables de entorno desde la raíz del backend
dotenv.config({ path: path.join(__dirname, '../../.env') });

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Conexión a MySQL exitosa (' + process.env.DB_HOST + ')');
    connection.release();
    return true;
  } catch (error) {
    console.error('❌ Error conectando a MySQL:', error);
    return false;
  }
}

// Función para inicializar las tablas necesarias si no existen
export async function initializeDatabase() {
  const connection = await pool.getConnection();
  try {
    console.log('📦 Inicializando esquema de base de datos...');
    
    // Tabla de Inscripciones (Enrollments) - Apuntando a app_user (ID numérico BIGINT)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS enrollments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId BIGINT NOT NULL,
        courseId INT NOT NULL,
        enrolledAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES app_user(id) ON DELETE CASCADE
      )
    `);

    console.log('✅ Base de datos lista (usando app_user existente).');
  } catch (error) {
    console.error('❌ Error al inicializar la base de datos:', error);
  } finally {
    connection.release();
  }
}

export default pool;
