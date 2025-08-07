import React from 'react';
import {loadStripe} from '@stripe/stripe-js';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY!);

const StripeCheckout = ({uid}: { uid: string }) => {
    const handleClick = async () => {
        const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/create-checkout-session`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({uid})
        });

        const {sessionId} = await res.json();

        const stripe = await stripePromise;
        stripe?.redirectToCheckout({sessionId});
    };

    return (
        <button onClick={handleClick} className="upgrade-button">
            Upgrade to Premium
        </button>
    );
};


export default StripeCheckout;
