import React, {useState} from 'react';
import {Button} from "@/components/ui/button";
import {t} from '@/i18n';
import {Input} from "@/components/ui/input";
import {Textarea} from "@/components/ui/textarea";
import {useToast} from "@/hooks/use-toast";
import {Label} from "@/components/ui/label";
import {useAuth} from "@/contexts/AuthContext.tsx";
import {Loader2, Send} from "lucide-react";

const ContactForm: React.FC = () => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        subject: '',
        message: ''
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const {toast} = useToast();

    const {user} = useAuth();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const {name, value} = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validate form
        if (!formData.name || !formData.email || !formData.message) {
            toast({
                title: t('contact.missingFields'),
                description: t('contact.missingFieldsDesc'),
                variant: "destructive"
            });
            return;
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
            toast({
                title: t('contact.invalidEmail'),
                description: t('contact.invalidEmailDesc'),
                variant: "destructive"
            });
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/contact`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    ...formData,
                    uid: user.uid,
                    userAgent: navigator.userAgent,
                    platform: navigator.platform,
                    language: navigator.language,
                }),
            });

            if (!response.ok) throw new Error("Network response was not ok");

            toast({
                title: t('contact.successTitle'),
                description: t('contact.successDesc'),
            });

            setFormData({
                name: "",
                email: "",
                subject: "",
                message: "",
            });
        } catch (error) {
            toast({
                title: t('contact.errorTitle'),
                description: t('contact.errorDesc'),
                variant: "destructive",
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <div className="space-y-4">
                <div>
                    <Label htmlFor="name" className="block mb-1">
                        {t('contact.nameLabel')} <span className="text-red-500">*</span>
                    </Label>
                    <Input
                        id="name"
                        name="name"
                        placeholder={t('contact.namePlaceholder')}
                        value={formData.name}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div>
                    <Label htmlFor="email" className="block mb-1">
                        {t('contact.emailLabel')} <span className="text-red-500">*</span>
                    </Label>
                    <Input
                        id="email"
                        name="email"
                        type="email"
                        placeholder={t('contact.emailPlaceholder')}
                        value={formData.email}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div>
                    <Label htmlFor="subject" className="block mb-1">
                        {t('contact.subjectLabel')}
                    </Label>
                    <Input
                        id="subject"
                        name="subject"
                        placeholder={t('contact.subjectPlaceholder')}
                        value={formData.subject}
                        onChange={handleChange}
                    />
                </div>

                <div>
                    <Label htmlFor="message" className="block mb-1">
                        {t('contact.messageLabel')} <span className="text-red-500">*</span>
                    </Label>
                    <Textarea
                        id="message"
                        name="message"
                        placeholder={t('contact.messagePlaceholder')}
                        rows={5}
                        value={formData.message}
                        onChange={handleChange}
                        required
                    />
                </div>
            </div>

            <Button
                type="submit"
                className="w-full"
                disabled={isSubmitting}
            >
                {isSubmitting ? (
                    <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin"/>
                        {t('contact.sending')}
                    </>
                ) : (
                    <>
                        <Send className="h-4 w-4 mr-2"/>
                        {t('contact.submit')}
                    </>
                )}
            </Button>

            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                {t('contact.formDisclaimer')}
            </p>
        </form>
    );
};

export default ContactForm;
