import React, {useState} from 'react';
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Switch} from "@/components/ui/switch";
import {Label} from "@/components/ui/label";
import {PlusCircle} from "lucide-react";
import {useToast} from "@/hooks/use-toast";
import {t, isRTL} from "@/i18n";

const hasArabicText = (text?: string): boolean => {
    return !!text && /[\u0600-\u06FF]/.test(text);
};

interface KeywordFormProps {
    onAddKeyword: (keyword: string, notificationEnabled: boolean) => Promise<void>;
}

const KeywordForm: React.FC<KeywordFormProps> = ({onAddKeyword}) => {
    const [keyword, setKeyword] = useState('');
    const [notificationEnabled, setNotificationEnabled] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const {toast} = useToast();

    const isKeywordArabic = hasArabicText(keyword);
    const shouldKeywordBeArabic = isKeywordArabic || isRTL;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!keyword.trim()) {
            toast({
                title: t('keyword.required'),
                description: t('keyword.requiredDesc'),
                variant: "destructive"
            });
            return;
        }

        setIsSubmitting(true);

        try {
            await onAddKeyword(keyword.trim(), notificationEnabled);
            setKeyword('');
            toast({
                title: t('keyword.added'),
                description: `"${keyword}" ${t('keyword.addedDesc')}`,
            });
        } catch (error) {
            toast({
                title: t('keyword.errorAdding'),
                description: t('keyword.errorAddingDesc'),
                variant: "destructive"
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 p-4 bg-white dark:bg-gray-800 rounded-lg shadow">
            <div>
                <Label
                    htmlFor="keyword"
                    className={isRTL || hasArabicText(t('keyword.addLabel')) ? "font-arabic" : ""}
                >
                    {t('keyword.addLabel')}
                </Label>
                <div className="flex gap-2 mt-1">
                    <Input
                        id="keyword"
                        placeholder={t('keyword.placeholder')}
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                        dir={isKeywordArabic ? 'rtl' : (isRTL ? 'rtl' : 'ltr')}
                        className={`flex-grow ${
                            shouldKeywordBeArabic ? 'font-arabic' : ''
                        } ${isKeywordArabic ? 'text-right' : ''}`}
                    />
                    <Button
                        type="submit"
                        disabled={isSubmitting || !keyword.trim()}
                        className={isRTL || hasArabicText(t('keyword.addButton')) ? "font-arabic" : ""}
                        dir={isRTL ? 'rtl' : 'ltr'}
                    >
                        <PlusCircle className={isRTL ? "ml-2" : "mr-2"} size={16}/>
                        {t('keyword.addButton')}
                    </Button>
                </div>
                <p className={`text-xs text-gray-500 dark:text-gray-400 mt-1 ${isRTL ? "font-arabic" : ""}`}>
                    {t('keyword.trackDesc')}
                </p>
            </div>

            <div className="flex items-center justify-between">
                <div>
                    <Label
                        htmlFor="notifications"
                        className={`mb-1 block ${isRTL || hasArabicText(t('keyword.enableNotifications')) ? "font-arabic" : ""}`}
                    >
                        {t('keyword.enableNotifications')}
                    </Label>
                    <p className={`text-xs text-gray-500 dark:text-gray-400 ${isRTL ? "font-arabic" : ""}`}>
                        {t('keyword.notificationDesc')}
                    </p>
                </div>
                <Switch
                    id="notifications"
                    checked={notificationEnabled}
                    onCheckedChange={setNotificationEnabled}
                />
            </div>
        </form>
    );
};

export default KeywordForm;
