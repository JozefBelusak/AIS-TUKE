import React from 'react';
import Card from '../components/Card';

export default function DepAdminHome(){
  return (
    <div className="stack">
      <h1>Katedrový admin</h1>
      <Card>
        <div className="muted">Spravujte učiteľov a študentov vašej katedry.</div>
      </Card>
    </div>
  );
}

