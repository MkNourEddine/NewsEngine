import React, {useEffect, useState} from 'react';
import StripeCheckout from '../components/StripeCheckout';
import {onAuthStateChanged, User} from "firebase/auth";
import {auth} from '../lib/firebase.ts';

const UpgradePage: React.FC = () => {
    const [uid, setUid] = useState<string | null>(null);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user: User | null) => {
            if (user) {
                setUid(user.uid);
            }
        });
        return () => unsubscribe();
    }, []);

    return (
        <div style={{maxWidth: 500, margin: '3rem auto', textAlign: 'center'}}>
            <h2>Upgrade to Premium</h2>
            <p>$1/month – Unlimited alerts, early access, and more.</p>
            {uid ? (
                <StripeCheckout uid={uid}/>
            ) : (
                <p style={{color: 'red', marginTop: '2rem'}}>
                    🚫 Missing user info.
                </p>
            )}
        </div>
    );
};

export default UpgradePage;
