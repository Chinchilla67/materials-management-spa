const express = require('express');
const cors = require('cors');
const db = require('./database');
const bcrypt = require('bcryptjs'); // ← БИБЛИОТЕКА ДЛЯ ХЭШИРОВАНИЯ

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// ============ ГЛАВНАЯ СТРАНИЦА ============

// Получить всех пользователей
app.get('/api/users', (req, res) => {
  const users = db.prepare('SELECT id, username, full_name, role FROM users').all();
  res.json(users);
});
// ============ АВТОРИЗАЦИЯ (С ХЭШИРОВАНИЕМ) ============

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  
  const user = db.prepare(
    'SELECT id, username, password_hash, full_name, role FROM users WHERE username = ?'
  ).get(username);

  if (!user) {
    return res.status(401).json({ error: 'Неверный логин или пароль' });
  }

  // Сравниваем введённый пароль с хэшем в базе
  const isMatch = bcrypt.compareSync(password, user.password_hash);
  
  if (!isMatch) {
    return res.status(401).json({ error: 'Неверный логин или пароль' });
  }

  res.json({
    id: user.id,
    username: user.username,
    full_name: user.full_name,
    role: user.role
  });
});

// ============ ПОЛЬЗОВАТЕЛИ ============

app.get('/api/users', (req, res) => {
  const users = db.prepare('SELECT id, username, full_name, role FROM users').all();
  res.json(users);
});

// ============ МАТЕРИАЛЫ ============

app.get('/api/materials', (req, res) => {
  const materials = db.prepare('SELECT * FROM materials ORDER BY name').all();
  res.json(materials);
});

app.post('/api/materials', (req, res) => {
  const { name, category, unit, quantity, min_quantity } = req.body;

  if (!name || !category || !unit) {
    return res.status(400).json({ error: 'Заполните все обязательные поля' });
  }

  try {
    const result = db.prepare(
      'INSERT INTO materials (name, category, unit, quantity, min_quantity) VALUES (?, ?, ?, ?, ?)'
    ).run(name, category, unit, quantity || 0, min_quantity || 5);

    res.json({
      success: true,
      message: 'Материал добавлен',
      id: result.lastInsertRowid
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/materials/:id', (req, res) => {
  const id = req.params.id;
  const { name, category, unit, quantity, min_quantity } = req.body;

  try {
    const material = db.prepare('SELECT * FROM materials WHERE id = ?').get(id);
    if (!material) {
      return res.status(404).json({ error: 'Материал не найден' });
    }

    db.prepare(
      'UPDATE materials SET name = ?, category = ?, unit = ?, quantity = ?, min_quantity = ? WHERE id = ?'
    ).run(name, category, unit, quantity, min_quantity, id);

    res.json({ success: true, message: 'Материал обновлён' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/materials/:id', (req, res) => {
  const id = req.params.id;

  try {
    const material = db.prepare('SELECT * FROM materials WHERE id = ?').get(id);
    if (!material) {
      return res.status(404).json({ error: 'Материал не найден' });
    }

    const usedInRequests = db.prepare(
      'SELECT COUNT(*) as count FROM request_items WHERE material_id = ?'
    ).get(id);

    if (usedInRequests.count > 0) {
      return res.status(400).json({ 
        error: 'Нельзя удалить: материал используется в заявках' 
      });
    }

    db.prepare('DELETE FROM materials WHERE id = ?').run(id);
    res.json({ success: true, message: 'Материал удалён' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ ЗАЯВКИ ============

app.post('/api/requests', (req, res) => {
  const { user_id, items } = req.body;
  
  try {
    const insertRequest = db.prepare(
      'INSERT INTO requests (user_id, status) VALUES (?, ?)'
    );
    const result = insertRequest.run(user_id, 'pending');
    const requestId = result.lastInsertRowid;

    const insertItem = db.prepare(
      'INSERT INTO request_items (request_id, material_id, quantity) VALUES (?, ?, ?)'
    );
    for (const item of items) {
      insertItem.run(requestId, item.material_id, item.quantity);
    }

    res.json({ 
      success: true, 
      message: 'Заявка создана', 
      request_id: requestId 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/requests', (req, res) => {
  const { user_id, role } = req.query;
  
  let query = `
    SELECT r.id, r.user_id, r.status, r.created_at, u.full_name as user_name,
    GROUP_CONCAT(m.name || ' (' || ri.quantity || ' ' || m.unit || ')', ', ') as items
    FROM requests r
    JOIN users u ON r.user_id = u.id
    LEFT JOIN request_items ri ON r.id = ri.request_id
    LEFT JOIN materials m ON ri.material_id = m.id
  `;
  
  if (role !== 'admin') {
    query += ` WHERE r.user_id = ${user_id}`;
  }
  
  query += ' GROUP BY r.id ORDER BY r.created_at DESC';
  
  const requests = db.prepare(query).all();
  res.json(requests);
});

app.get('/api/requests/:id', (req, res) => {
  const requestId = req.params.id;

  const request = db.prepare(`
    SELECT r.*, u.full_name as user_name
    FROM requests r
    JOIN users u ON r.user_id = u.id
    WHERE r.id = ?
  `).get(requestId);

  if (!request) return res.status(404).json({ error: 'Заявка не найдена' });

  const items = db.prepare(`
    SELECT ri.*, m.name, m.unit
    FROM request_items ri
    JOIN materials m ON ri.material_id = m.id
    WHERE ri.request_id = ?
  `).all(requestId);

  res.json({ ...request, items });
});

app.put('/api/requests/:id/approve', (req, res) => {
  const requestId = req.params.id;
  const adminId = req.body.admin_id;

  try {
    const approveTransaction = db.transaction(() => {
      const request = db.prepare(
        'SELECT status FROM requests WHERE id = ?'
      ).get(requestId);

      if (!request) throw new Error('Заявка не найдена');
      if (request.status !== 'pending') throw new Error('Заявка уже обработана');

      const items = db.prepare(
        'SELECT * FROM request_items WHERE request_id = ?'
      ).all(requestId);

      for (const item of items) {
        const material = db.prepare(
          'SELECT name, quantity FROM materials WHERE id = ?'
        ).get(item.material_id);

        if (!material) throw new Error('Материал не найден');
        if (material.quantity < item.quantity) {
          throw new Error(`Недостаточно "${material.name}" на складе (есть: ${material.quantity}, запрошено: ${item.quantity})`);
        }
      }

      for (const item of items) {
        db.prepare(
          'UPDATE materials SET quantity = quantity - ? WHERE id = ?'
        ).run(item.quantity, item.material_id);
      }

      db.prepare(
        'UPDATE requests SET status = ?, approved_by = ?, approved_at = CURRENT_TIMESTAMP WHERE id = ?'
      ).run('approved', adminId, requestId);

      return { success: true, message: 'Заявка одобрена, остатки обновлены' };
    });

    const result = approveTransaction();
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.put('/api/requests/:id/reject', (req, res) => {
  const requestId = req.params.id;
  const adminId = req.body.admin_id;

  try {
    const request = db.prepare('SELECT status FROM requests WHERE id = ?').get(requestId);

    if (!request) return res.status(404).json({ error: 'Заявка не найдена' });
    if (request.status !== 'pending') {
      return res.status(400).json({ error: 'Заявка уже обработана' });
    }

    db.prepare(
      'UPDATE requests SET status = ?, approved_by = ?, approved_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run('rejected', adminId, requestId);

    res.json({ success: true, message: 'Заявка отклонена' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ ЗАПУСК СЕРВЕРА ============

app.listen(PORT, () => {
  console.log(` Сервер запущен на http://localhost:${PORT}`);
  console.log(`Проверить материалы: http://localhost:${PORT}/api/materials`);
});