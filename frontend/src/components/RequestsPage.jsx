import { useState, useEffect } from 'react';
import axios from 'axios';

function RequestsPage({ user, onBack }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = () => {
    setLoading(true);
    axios.get('http://localhost:3001/api/requests', {
      params: { user_id: user.id, role: user.role }
    })
      .then(response => {
        setRequests(response.data);
        setLoading(false);
      })
      .catch(error => {
        console.error('Ошибка:', error);
        setLoading(false);
      });
  };

  const approveRequest = async (requestId) => {
    if (!confirm('Одобрить заявку? Остатки на складе будут списаны.')) return;
    
    try {
      await axios.put(`http://localhost:3001/api/requests/${requestId}/approve`, {
        admin_id: user.id
      });
      setMessage('✅ Заявка одобрена, остатки обновлены');
      loadRequests();
    } catch (error) {
      setMessage('❌ ' + (error.response?.data?.error || 'Ошибка'));
    }
    setTimeout(() => setMessage(''), 3000);
  };

  const rejectRequest = async (requestId) => {
    if (!confirm('Отклонить заявку?')) return;
    
    try {
      await axios.put(`http://localhost:3001/api/requests/${requestId}/reject`, {
        admin_id: user.id
      });
      setMessage('Заявка отклонена');
      loadRequests();
    } catch (error) {
      setMessage('❌ Ошибка');
    }
    setTimeout(() => setMessage(''), 3000);
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: { bg: '#ffc107', color: '#333', text: '⏳ Ожидает' },
      approved: { bg: '#28a745', color: 'white', text: '✅ Одобрена' },
      rejected: { bg: '#dc3545', color: 'white', text: '❌ Отклонена' }
    };
    const s = styles[status] || styles.pending;
    return <span style={{ padding: '5px 10px', borderRadius: '15px', backgroundColor: s.bg, color: s.color, fontSize: '14px' }}>{s.text}</span>;
  };

  if (loading) return <p style={{ padding: '20px' }}>Загрузка заявок...</p>;

  return (
    <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2>📋 Заявки {user.role === 'admin' ? '(все)' : '(мои)'}</h2>
        <button onClick={onBack} style={{ padding: '8px 16px', backgroundColor: '#6c757d', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          ← Назад к материалам
        </button>
      </div>

      {message && (
        <div style={{ padding: '15px', backgroundColor: '#e9ecef', borderRadius: '4px', marginBottom: '20px' }}>
          {message}
        </div>
      )}

      {requests.length === 0 ? (
        <p style={{ padding: '20px', textAlign: 'center', color: '#666' }}>Заявок пока нет</p>
      ) : (
        <table border="1" cellPadding="10" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th>№</th>
              <th>Автор</th>
              <th>Материалы</th>
              <th>Дата</th>
              <th>Статус</th>
              {user.role === 'admin' && <th>Действия</th>}
            </tr>
          </thead>
          <tbody>
            {requests.map(req => (
              <tr key={req.id}>
                <td>{req.id}</td>
                <td>{req.user_name}</td>
                <td>{req.items || '—'}</td>
                <td>{new Date(req.created_at).toLocaleString('ru-RU')}</td>
                <td>{getStatusBadge(req.status)}</td>
                {user.role === 'admin' && (
                  <td>
                    {req.status === 'pending' ? (
                      <>
                        <button onClick={() => approveRequest(req.id)} style={{ marginRight: '5px', padding: '5px 10px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Одобрить</button>
                        <button onClick={() => rejectRequest(req.id)} style={{ padding: '5px 10px', backgroundColor: '#dc3545', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Отклонить</button>
                      </>
                    ) : (
                      <span style={{ color: '#999' }}>Обработана</span>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default RequestsPage;