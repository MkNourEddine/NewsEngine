import React from 'react';

const UpgradeCancel: React.FC = () => (
    <div style={{textAlign: 'center', marginTop: '3rem'}}>
        <h2>❌ Upgrade Cancelled</h2>
        <p>You can try again at any time to unlock Premium features.</p>
        <a href="/upgrade">Return to Upgrade Page</a>
    </div>
);

export default UpgradeCancel;
