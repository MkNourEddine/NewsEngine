import React, {useEffect, useState} from 'react';
import QRCode from 'qrcode';
import dayjs from 'dayjs';
import {getDatabase, ref, set} from 'firebase/database';
import {getAuth, User} from 'firebase/auth';

const QRCodeSync: React.FC = () => {
    const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
    const [expiresAt, setExpiresAt] = useState<string | null>(null);

    useEffect(() => {
        const generateQRCode = async () => {
            const auth = getAuth();
            const user: User | null = auth.currentUser;
            if (!user) return;

            const uid: string = user.uid;
            const db = getDatabase();
            const qrRef = ref(db, `users/${uid}/qrCode`);

            const expires: number = Date.now() + 5 * 60 * 1000; // 5 minutes

            // Update Firebase with new QR info
            await set(qrRef, {
                used: false,
                expires,
            });

            // Create QR code from UID
            const dataUrl: string = await QRCode.toDataURL(uid);
            setQrDataUrl(dataUrl);
            setExpiresAt(dayjs(expires).format('HH:mm:ss'));
        };

        generateQRCode();
    }, []);

    return (
        <div style={{textAlign: 'center'}}>
            {qrDataUrl ? (
                <>
                    <img src={qrDataUrl} alt="QR Code" style={{width: 200, height: 200}}/>
                </>
            ) : (
                <p>Generating QR code...</p>
            )}
        </div>
    );
};

export default QRCodeSync;
