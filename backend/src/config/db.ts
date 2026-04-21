import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import path from 'path';
import fs from 'fs';

const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

let db: Database | null = null;

export async function testConnection() {
  try {
    db = await open({
      filename: path.join(dataDir, 'database.sqlite'),
      driver: sqlite3.Database
    });
    console.log('✅ Conexión a SQLite exitosa (archivo local)');
    return true;
  } catch (error) {
    console.error('❌ Error conectando a SQLite:', error);
    return false;
  }
}

export async function initializeDatabase() {
  if (!db) return;
  try {
    console.log('📦 Inicializando esquema de base de datos...');
    
    // Tabla de usuarios
    await db.exec(`
      CREATE TABLE IF NOT EXISTS app_user (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        is_account_non_expired INTEGER,
        is_account_non_locked INTEGER,
        is_credentials_non_expired INTEGER,
        is_enabled INTEGER,
        username TEXT,
        email TEXT UNIQUE,
        names TEXT,
        password TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabla de inscripciones
    await db.exec(`
      CREATE TABLE IF NOT EXISTS enrollments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER NOT NULL,
        courseId INTEGER NOT NULL,
        enrolledAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES app_user(id) ON DELETE CASCADE
      )
    `);

    console.log('✅ Base de datos lista (SQLite local activo).');
  } catch (error) {
    console.error('❌ Error al inicializar la base de datos:', error);
  }
}

// Simulamos la interfaz de MySQL Pool para no romper 'store.ts'
const pool = {
  execute: async <T = any>(sql: string, params: any[] = []): Promise<[T]> => {
    if (!db) throw new Error('DB not initialized');
    
    // Adaptar consultas SELECT
    if (sql.trim().toUpperCase().startsWith('SELECT')) {
      const rows = await db.all(sql, params);
      return [rows as unknown as T];
    } 
    // Adaptar consultas INSERT/UPDATE/DELETE
    else {
      await db.run(sql, params);
      return [[] as unknown as T];
    }
  }
};

export default pool;
