import React, {useState} from 'react';
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Switch} from "@/components/ui/switch";
import {Label} from "@/components/ui/label";
import {PlusCircle} from "lucide-react";
import {useToast} from "@/hooks/use-toast";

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
                title: "Keyword Required",
                description: "Please enter a keyword to add",
                variant: "destructive"
            });
            return;
        }

        setIsSubmitting(true);

        try {
            await onAddKeyword(keyword.trim(), notificationEnabled);
            setKeyword('');
            toast({
                title: "Keyword Added",
                description: `"${keyword}" added to your keywords list`,
            });
        } catch (error) {
            toast({
                title: "Error Adding Keyword",
                description: "There was a problem adding your keyword. Please try again.",
                variant: "destructive"
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 p-4 bg-white dark:bg-gray-800 rounded-lg shadow">
            <div>
                <Label htmlFor="keyword">Add Keyword</Label>
                <div className="flex gap-2 mt-1">
                    <Input
                        id="keyword"
                        placeholder="Enter keyword or phrase"
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                        className="flex-grow"
                    />
                    <Button type="submit" disabled={isSubmitting || !keyword.trim()}>
                        <PlusCircle className="mr-2" size={16}/>
                        Add
                    </Button>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Add keywords to track specific topics in your news feed
                </p>
            </div>

            <div className="flex items-center justify-between">
                <div>
                    <Label htmlFor="notifications" className="mb-1 block">Enable Notifications</Label>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        Receive notifications for articles with this keyword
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
