import { useState, useEffect } from 'react';
import axios from 'axios';

function MaterialForm({ material, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    name: '',
    category: 'Канцелярия',
    unit: 'шт',
    quantity: 0,
    min_quantity: 5
  });
  const [error, setError] = useState('');

  // Если передан материал — режим редактирования
  useEffect(() => {
    if (material) {
      setFormData({
        name: material.name,
        category: material.category,
        unit: material.unit,
        quantity: material.quantity,
        min_quantity: material.min_quantity
      });
    }
  }, [material]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      if (material) {
        // Редактирование
        await axios.put(`http://localhost:3001/api/materials/${material.id}`, formData);
        onSave('Материал обновлён');
      } else {
        // Создание
        await axios.post('http://localhost:3001/api/materials', formData);
        onSave('Материал добавлен');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка при сохранении');
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '500px', margin: '0 auto' }}>
      <h2>{material ? '✏️ Редактирование материала' : '➕ Добавление материала'}</h2>

      {error && (
        <div style={{ padding: '10px', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '4px', marginBottom: '15px' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '15px' }}>
          <label><strong>Название *</strong></label><br />
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
            style={{ width: '100%', padding: '8px', marginTop: '5px', boxSizing: 'border-box' }}
          />
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label><strong>Категория *</strong></label><br />
          <select
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            style={{ width: '100%', padding: '8px', marginTop: '5px' }}
          >
            <option>Канцелярия</option>
            <option>Питьё</option>
            <option>Бытовая химия</option>
            <option>Электроника</option>
            <option>Мебель</option>
            <option>Другое</option>
          </select>
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label><strong>Единица измерения *</strong></label><br />
          <select
            value={formData.unit}
            onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
            style={{ width: '100%', padding: '8px', marginTop: '5px' }}
          >
            <option>шт</option>
            <option>пачка</option>
            <option>бут</option>
            <option>коробка</option>
            <option>литр</option>
            <option>кг</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: '15px', marginBottom: '15px' }}>
          <div style={{ flex: 1 }}>
            <label><strong>Количество</strong></label><br />
            <input
              type="number"
              min="0"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })}
              style={{ width: '100%', padding: '8px', marginTop: '5px', boxSizing: 'border-box' }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label><strong>Мин. порог</strong></label><br />
            <input
              type="number"
              min="0"
              value={formData.min_quantity}
              onChange={(e) => setFormData({ ...formData, min_quantity: parseInt(e.target.value) || 0 })}
              style={{ width: '100%', padding: '8px', marginTop: '5px', boxSizing: 'border-box' }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="submit"
            style={{ padding: '10px 20px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          >
            {material ? 'Сохранить' : 'Добавить'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            style={{ padding: '10px 20px', backgroundColor: '#6c757d', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          >
            Отмена
          </button>
        </div>
      </form>
    </div>
  );
}

export default MaterialForm;