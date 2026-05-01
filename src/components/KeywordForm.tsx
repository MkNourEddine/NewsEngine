import React, {useState} from 'react';
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Switch} from "@/components/ui/switch";
import {Label} from "@/components/ui/label";
import {PlusCircle} from "lucide-react";
import {useToast} from "@/hooks/use-toast";
import {t} from "@/i18n";

interface KeywordFormProps {
    onAddKeyword: (keyword: string, notificationEnabled: boolean) => Promise<void>;
}

const KeywordForm: React.FC<KeywordFormProps> = ({onAddKeyword}) => {
    const [keyword, setKeyword] = useState('');
    const [notificationEnabled, setNotificationEnabled] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const {toast} = useToast();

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
                <Label htmlFor="keyword">{t('keyword.addLabel')}</Label>
                <div className="flex gap-2 mt-1">
                    <Input
                        id="keyword"
                        placeholder={t('keyword.placeholder')}
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                        className="flex-grow"
                    />
                    <Button type="submit" disabled={isSubmitting || !keyword.trim()}>
                        <PlusCircle className="mr-2" size={16}/>
                        {t('keyword.addButton')}
                    </Button>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {t('keyword.trackDesc')}
                </p>
            </div>

            <div className="flex items-center justify-between">
                <div>
                    <Label htmlFor="notifications" className="mb-1 block">{t('keyword.enableNotifications')}</Label>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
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
