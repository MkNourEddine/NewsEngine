import React, {useState} from 'react';
import {Smartphone, Loader2, Mail, CheckCircle2, Sparkles} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {useToast} from '@/hooks/use-toast';
import {useAuth} from '@/contexts/AuthContext';
import {t} from '@/i18n';

const AppPromoBanner: React.FC = () => {
    const [email, setEmail] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const {toast} = useToast();
    const {user, preferences} = useAuth();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email || !emailRegex.test(email)) {
            toast({
                title: t('contact.invalidEmail'),
                description: t('contact.invalidEmailDesc'),
                variant: 'destructive',
            });
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/contact`, {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({
                    name: email.split('@')[0],
                    email,
                    subject: 'Android App Trial Request',
                    message: `User is requesting access to the News Engine Android app on Google Play (Closed Testing). Please add this email to the testers list: ${email}`,
                    uid: user?.uid || 'anonymous',
                    userAgent: navigator.userAgent,
                    platform: navigator.platform,
                    language: navigator.language,
                }),
            });

            if (!response.ok) throw new Error('Network response was not ok');

            setIsSubmitted(true);
            toast({
                title: t('appPromo.successTitle'),
                description: t('appPromo.successDesc'),
            });
        } catch {
            toast({
                title: t('contact.errorTitle'),
                description: t('contact.errorDesc'),
                variant: 'destructive',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const screenshotSrc = preferences.darkMode
        ? '/app-screenshot-dark.jpg'
        : '/app-screenshot-light.jpg';

    return (
        <section className="relative overflow-hidden rounded-2xl my-8 border border-blue-200/50 dark:border-blue-800/30">
            {/* Background gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-indigo-50/80 to-purple-50 dark:from-gray-800/90 dark:via-gray-800 dark:to-indigo-950/50"/>

            {/* Decorative orbs */}
            <div
                className="absolute -top-20 -right-20 w-64 h-64 bg-blue-400/10 dark:bg-blue-400/5 rounded-full blur-3xl"/>
            <div
                className="absolute -bottom-20 -left-20 w-64 h-64 bg-purple-400/10 dark:bg-purple-400/5 rounded-full blur-3xl"/>

            <div className="relative z-10 p-6 md:p-8">
                <div className="flex flex-col md:flex-row items-center gap-6 md:gap-10">

                    {/* Phone mockup */}
                    <div className="flex-shrink-0 order-1 md:order-2">
                        <div className="relative">
                            <div
                                className="w-44 h-[22rem] bg-gray-900 rounded-[2rem] p-[6px] shadow-2xl shadow-blue-500/10 dark:shadow-blue-500/5 ring-1 ring-gray-800/50">
                                <div className="w-full h-full bg-white dark:bg-gray-900 rounded-[1.6rem] overflow-hidden">
                                    <img
                                        src={screenshotSrc}
                                        alt={t('appPromo.screenshotAlt')}
                                        className="w-full h-full object-cover"
                                        loading="lazy"
                                    />
                                </div>
                            </div>
                            {/* Notch */}
                            <div
                                className="absolute top-0 left-1/2 -translate-x-1/2 w-20 h-[6px] bg-gray-900 rounded-b-xl"/>
                            {/* Glow effect */}
                            <div
                                className="absolute inset-0 rounded-[2rem] bg-gradient-to-t from-blue-500/10 to-transparent pointer-events-none"/>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 order-2 md:order-1">
                        <div className="flex items-center gap-2 mb-3">
                            <div
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-semibold">
                                <Sparkles size={12}/>
                                {t('appPromo.badge')}
                            </div>
                        </div>

                        <h3 className="text-xl md:text-2xl font-bold mb-2 text-gray-900 dark:text-white">
                            {t('appPromo.title')}
                        </h3>

                        <p className="text-gray-600 dark:text-gray-300 mb-4 text-sm md:text-base leading-relaxed">
                            {t('appPromo.desc')}
                        </p>

                        {/* How it works */}
                        <div className="mb-5 space-y-2">
                            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">
                                {t('appPromo.howItWorks')}
                            </p>
                            <div className="flex items-start gap-2">
                                <span
                                    className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xs font-bold">1</span>
                                <span
                                    className="text-sm text-gray-600 dark:text-gray-300">{t('appPromo.step1')}</span>
                            </div>
                            <div className="flex items-start gap-2">
                                <span
                                    className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xs font-bold">2</span>
                                <span
                                    className="text-sm text-gray-600 dark:text-gray-300">{t('appPromo.step2')}</span>
                            </div>
                            <div className="flex items-start gap-2">
                                <span
                                    className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xs font-bold">3</span>
                                <span
                                    className="text-sm text-gray-600 dark:text-gray-300">{t('appPromo.step3')}</span>
                            </div>
                        </div>

                        {/* Request form or success state */}
                        {isSubmitted ? (
                            <div
                                className="flex items-center gap-3 p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/40">
                                <CheckCircle2 className="text-green-600 dark:text-green-400 flex-shrink-0" size={24}/>
                                <div>
                                    <p className="font-semibold text-green-800 dark:text-green-300 text-sm">
                                        {t('appPromo.successTitle')}
                                    </p>
                                    <p className="text-green-700 dark:text-green-400 text-xs">
                                        {t('appPromo.successDesc')}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
                                <div className="relative flex-1">
                                    <Mail
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
                                        size={16}/>
                                    <Input
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder={t('appPromo.emailPlaceholder')}
                                        className="pl-9 bg-white dark:bg-gray-800/80 border-gray-200 dark:border-gray-700"
                                        required
                                    />
                                </div>
                                <Button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="bg-blue-600 hover:bg-blue-700 text-white px-5 whitespace-nowrap"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="h-4 w-4 mr-2 animate-spin"/>
                                            {t('contact.sending')}
                                        </>
                                    ) : (
                                        <>
                                            <Smartphone className="h-4 w-4 mr-2"/>
                                            {t('appPromo.requestButton')}
                                        </>
                                    )}
                                </Button>
                            </form>
                        )}

                        <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-2">
                            {t('appPromo.note')}
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default AppPromoBanner;
