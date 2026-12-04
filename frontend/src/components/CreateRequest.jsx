import { useState, useEffect } from 'react';
import axios from 'axios';

function CreateRequest({ user, onClose }) {
  const [materials, setMaterials] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [success, setSuccess] = useState('');

  useEffect(() => {
    // Загружаем список материалов
    axios.get('http://localhost:3001/api/materials')
      .then(response => setMaterials(response.data))
      .catch(error => console.error('Ошибка:', error));
  }, []);

  const addMaterial = (materialId) => {
    const material = materials.find(m => m.id === parseInt(materialId));
    if (material && material.quantity > 0) {
      setSelectedItems([...selectedItems, { material_id: material.id, quantity: 1, name: material.name, unit: material.unit }]);
    }
  };

  const updateQuantity = (index, quantity) => {
    const newItems = [...selectedItems];
    newItems[index].quantity = parseInt(quantity);
    setSelectedItems(newItems);
  };

  const removeItem = (index) => {
    setSelectedItems(selectedItems.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (selectedItems.length === 0) {
      alert('Добавьте хотя бы один материал');
      return;
    }

    try {
      await axios.post('http://localhost:3001/api/requests', {
        user_id: user.id,
        items: selectedItems.map(item => ({ material_id: item.material_id, quantity: item.quantity }))
      });
      
      setSuccess('Заявка успешно создана!');
      setSelectedItems([]);
      setTimeout(() => onClose(), 2000);
    } catch (error) {
      alert('Ошибка при создании заявки');
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <h2>📝 Создание заявки на материалы</h2>
      
      {success && <div style={{ padding: '15px', backgroundColor: '#d4edda', color: '#155724', borderRadius: '4px', marginBottom: '20px' }}>{success}</div>}
      
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '20px' }}>
          <label><strong>Выберите материал:</strong></label>
          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <select 
              onChange={(e) => addMaterial(e.target.value)}
              style={{ flex: 1, padding: '10px' }}
            >
              <option value="">-- Выберите материал --</option>
              {materials.map(m => (
                <option key={m.id} value={m.id} disabled={m.quantity === 0}>
                  {m.name} (остаток: {m.quantity} {m.unit})
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedItems.length > 0 && (
          <div style={{ marginBottom: '20px' }}>
            <h3>Выбранные материалы:</h3>
            <table border="1" cellPadding="10" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th>Материал</th>
                  <th>Количество</th>
                  <th>Действие</th>
                </tr>
              </thead>
              <tbody>
                {selectedItems.map((item, index) => (
                  <tr key={index}>
                    <td>{item.name}</td>
                    <td>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => updateQuantity(index, e.target.value)}
                        style={{ width: '80px', padding: '5px' }}
                      />
                      <span style={{ marginLeft: '5px' }}>{item.unit}</span>
                    </td>
                    <td>
                      <button 
                        type="button"
                        onClick={() => removeItem(index)}
                        style={{ padding: '5px 10px', backgroundColor: '#dc3545', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                      >
                        Удалить
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            type="submit"
            style={{ padding: '12px 24px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '16px' }}
          >
            Создать заявку
          </button>
          <button 
            type="button"
            onClick={onClose}
            style={{ padding: '12px 24px', backgroundColor: '#6c757d', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '16px' }}
          >
            Отмена
          </button>
        </div>
      </form>
    </div>
  );
}

export default CreateRequest;