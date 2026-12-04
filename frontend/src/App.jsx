import { useState, useEffect } from 'react';
import LoginPage from './components/LoginPage';
import MaterialsPage from './components/MaterialsPage';

function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    setUser(null);
  };

  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div>
      <h1 style={{ padding: '20px' }}>Система учёта расходных материалов</h1>
      <MaterialsPage user={user} onLogout={handleLogout} />
    </div>
  );
}

export default App;