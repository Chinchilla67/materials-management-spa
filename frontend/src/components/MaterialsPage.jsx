import { useState, useEffect } from 'react';
import axios from 'axios';
import CreateRequest from './CreateRequest';
import RequestsPage from './RequestsPage';
import MaterialForm from './MaterialForm';

function MaterialsPage({ user, onLogout }) {
  const [materials, setMaterials] = useState([]);
  const [page, setPage] = useState('materials');
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadMaterials();
  }, []);

  const loadMaterials = () => {
    axios.get('http://localhost:3001/api/materials')
      .then(response => setMaterials(response.data))
      .catch(error => console.error('Ошибка:', error));
  };

  const handleSaveMaterial = (msg) => {
    setMessage('✅ ' + msg);
    setEditingMaterial(null);
    setPage('materials');
    loadMaterials();
    setTimeout(() => setMessage(''), 3000);
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Удалить материал "${name}"?`)) return;

    try {
      await axios.delete(`http://localhost:3001/api/materials/${id}`);
      setMessage('✅ Материал удалён');
      loadMaterials();
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      alert(error.response?.data?.error || 'Ошибка при удалении');
    }
  };

  // Страница формы материала
  if (page === 'materialForm') {
    return (
      <MaterialForm
        material={editingMaterial}
        onSave={handleSaveMaterial}
        onCancel={() => { setPage('materials'); setEditingMaterial(null); }}
      />
    );
  }

  // Страница создания заявки
  if (page === 'request') {
    return <CreateRequest user={user} onClose={() => setPage('materials')} />;
  }

  // Страница заявок
  if (page === 'requests') {
    return <RequestsPage user={user} onBack={() => setPage('materials')} />;
  }

  // Главная страница — список материалов
  return (
    <div style={{ padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2>📦 Список материалов</h2>
        <div>
          <span>{user.full_name} ({user.role === 'admin' ? 'Администратор' : 'Сотрудник'})</span>
          <button onClick={onLogout} style={{ marginLeft: '15px', padding: '8px 16px', backgroundColor: '#dc3545', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Выйти</button>
        </div>
      </div>

      {message && (
        <div style={{ padding: '12px', backgroundColor: '#d4edda', color: '#155724', borderRadius: '4px', marginBottom: '15px' }}>
          {message}
        </div>
      )}

      <div style={{ marginBottom: '20px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        {user.role === 'admin' && (
          <button
            onClick={() => { setEditingMaterial(null); setPage('materialForm'); }}
            style={{ padding: '10px 20px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          >
            ➕ Добавить материал
          </button>
        )}
        <button
          onClick={() => setPage('request')}
          style={{ padding: '10px 20px', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        >
          📝 Создать заявку
        </button>
        <button
          onClick={() => setPage('requests')}
          style={{ padding: '10px 20px', backgroundColor: '#6f42c1', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        >
          📋 Мои заявки {user.role === 'admin' && '(все)'}
        </button>
      </div>

      <table border="1" cellPadding="10" style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th>ID</th>
            <th>Название</th>
            <th>Категория</th>
            <th>Единица</th>
            <th>Количество</th>
            <th>Мин. порог</th>
            {user.role === 'admin' && <th>Действия</th>}
          </tr>
        </thead>
        <tbody>
          {materials.map(m => (
            <tr key={m.id} style={{ backgroundColor: m.quantity <= m.min_quantity ? '#fff3cd' : 'white' }}>
              <td>{m.id}</td>
              <td>{m.name}</td>
              <td>{m.category}</td>
              <td>{m.unit}</td>
              <td><strong>{m.quantity}</strong></td>
              <td>{m.min_quantity}</td>
              {user.role === 'admin' && (
                <td>
                  <button
                    onClick={() => { setEditingMaterial(m); setPage('materialForm'); }}
                    style={{ marginRight: '5px', padding: '5px 10px', backgroundColor: '#ffc107', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleDelete(m.id, m.name)}
                    style={{ padding: '5px 10px', backgroundColor: '#dc3545', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                  >
                    🗑️
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <p style={{ marginTop: '10px', color: '#666', fontSize: '14px' }}>
        💡 Жёлтым подсвечены материалы, количество которых ниже минимального порога
      </p>
    </div>
  );
}

export default MaterialsPage;