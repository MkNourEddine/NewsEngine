import React, {useState, useEffect} from 'react';
import {Button} from "@/components/ui/button";
import {Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle} from "@/components/ui/card";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {detectBrowserLanguage, detectUserCountry, countries, languages} from '@/lib/countries';
import {useToast} from "@/hooks/use-toast";
import {Search} from "lucide-react";

interface OnboardingProps {
    onComplete: (language: string, country: string) => void;
}

const Onboarding: React.FC<OnboardingProps> = ({onComplete}) => {
    const [currentStep, setCurrentStep] = useState(1);
    const [selectedLanguage, setSelectedLanguage] = useState<string>('');
    const [selectedCountry, setSelectedCountry] = useState<string>('');
    const [filteredCountries, setFilteredCountries] = useState(countries);
    const [searchQuery, setSearchQuery] = useState('');
    const {toast} = useToast();

    useEffect(() => {
        // Detect browser language and country
        const detectLanguage = async () => {
            const detectedLanguage = detectBrowserLanguage();
            setSelectedLanguage(detectedLanguage);
        };

        const detectCountry = async () => {
            const detectedCountry = await detectUserCountry();
            setSelectedCountry(detectedCountry);
        };

        detectLanguage();
        detectCountry();
    }, []);

    useEffect(() => {
        if (searchQuery) {
            const filtered = countries.filter(country =>
                country.name.toLowerCase().includes(searchQuery.toLowerCase())
            );
            setFilteredCountries(filtered);
        } else {
            setFilteredCountries(countries);
        }
    }, [searchQuery]);

    const handleNext = () => {
        if (currentStep === 1) {
            if (!selectedLanguage) {
                toast({
                    title: "Language Required",
                    description: "Please select your preferred language.",
                    variant: "destructive"
                });
                return;
            }
            setCurrentStep(2);
        } else if (currentStep === 2) {
            if (!selectedCountry) {
                toast({
                    title: "Country Required",
                    description: "Please select your country.",
                    variant: "destructive"
                });
                return;
            }
            onComplete(selectedLanguage, selectedCountry);
        }
    };

    const handlePrevious = () => {
        if (currentStep > 1) {
            setCurrentStep(currentStep - 1);
        }
    };

    return (
        <div
            className="flex items-center justify-center min-h-screen bg-gradient-to-b from-blue-50 to-white dark:from-gray-900 dark:to-gray-800 p-4">
            <Card className="w-full max-w-md mx-auto shadow-lg">
                <CardHeader className="text-center">
                    <div className="flex justify-center mb-4">
                        <img src="/logo.png" alt="News Engine" className="h-16" onError={(e) => {
                            e.currentTarget.src = "https://via.placeholder.com/160x90?text=News+Engine";
                        }}/>
                    </div>
                    <CardTitle className="text-2xl font-bold">Welcome to News Engine</CardTitle>
                    <CardDescription>
                        {currentStep === 1
                            ? "Choose your preferred language for news sources."
                            : "Select your country to personalize your news feed."}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {currentStep === 1 ? (
                        <div className="space-y-4">
                            <label className="block text-sm font-medium mb-1">Select Language</label>
                            <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select your preferred language"/>
                                </SelectTrigger>
                                <SelectContent>
                                    {languages.map((language) => (
                                        <SelectItem key={language.code} value={language.code}>
                                            {language.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <label className="block text-sm font-medium mb-1">Select Country</label>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                                        size={16}/>
                                <input
                                    type="text"
                                    placeholder="Search countries..."
                                    className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                            <div className="max-h-60 overflow-y-auto mt-2 border border-gray-200 rounded-md">
                                {filteredCountries.map((country) => (
                                    <div
                                        key={country.code}
                                        className={`flex items-center p-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 ${
                                            selectedCountry === country.name ? 'bg-blue-50 dark:bg-gray-600' : ''
                                        }`}
                                        onClick={() => setSelectedCountry(country.name)}
                                    >
                                        <img src={`https://flagcdn.com/16x12/${country.icon}.png`} width="16"
                                             height="12" alt={country.name} className='mr-2 inline'/>
                                        <span>{country.name}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </CardContent>
                <CardFooter className="flex justify-between">
                    {currentStep > 1 ? (
                        <Button variant="outline" onClick={handlePrevious}>
                            Back
                        </Button>
                    ) : (
                        <div></div>
                    )}
                    <Button onClick={handleNext}>
                        {currentStep === 2 ? "Get Started" : "Next"}
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
};

export default Onboarding;
