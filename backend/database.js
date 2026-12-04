const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs'); // ← БИБЛИОТЕКА ДЛЯ ХЭШИРОВАНИЯ

const db = new Database(path.join(__dirname, 'office.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT DEFAULT 'employee',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS materials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT,
    unit TEXT DEFAULT 'шт',
    quantity INTEGER DEFAULT 0,
    min_quantity INTEGER DEFAULT 5,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    approved_by INTEGER,
    approved_at DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (approved_by) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS request_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER NOT NULL,
    material_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    FOREIGN KEY (request_id) REFERENCES requests(id) ON DELETE CASCADE,
    FOREIGN KEY (material_id) REFERENCES materials(id)
  );
`);

// Добавляем тестовые данные, только если таблица пользователей пустая
const usersCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
if (usersCount.count === 0) {
  // Генерируем "соль" и хэшируем пароли
  const salt = bcrypt.genSaltSync(10);
  const hashAdmin = bcrypt.hashSync('admin123', salt);
  const hashEmp = bcrypt.hashSync('emp123', salt);

  const insertUser = db.prepare(
    'INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)'
  );
  insertUser.run('admin', hashAdmin, 'Иванов Иван (Администратор)', 'admin');
  insertUser.run('employee', hashEmp, 'Петров Пётр (Сотрудник)', 'employee');

  const insertMaterial = db.prepare(
    'INSERT INTO materials (name, category, unit, quantity, min_quantity) VALUES (?, ?, ?, ?, ?)'
  );
  insertMaterial.run('Бумага A4', 'Канцелярия', 'пачка', 25, 10);
  insertMaterial.run('Ручки синие', 'Канцелярия', 'шт', 50, 20);
  insertMaterial.run('Вода 19л', 'Питьё', 'бут', 3, 5);
  insertMaterial.run('Цветная бумага', 'Канцелярия', 'пачка', 8, 5);
  insertMaterial.run('Средство для мытья пола', 'Бытовая химия', 'бут', 2, 3);

  console.log(' Тестовые данные успешно добавлены в базу!');
}

module.exports = db;