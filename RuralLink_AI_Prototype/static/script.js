"use strict";

/* =========================================
   RURALCONNECT AI
   CORRECTED MAIN JAVASCRIPT
   Flask Backend: Port 5004
========================================= */

const API = "";

const $ = id => document.getElementById(id);

const DB_NAME = "RuralConnectAI";
const DB_VERSION = 1;
const STORE_NAME = "weatherData";

const WEATHER_REFRESH = 15 * 60 * 1000;
const REGIONAL_REFRESH = 60 * 60 * 1000;

const WORLD_CITIES = [
    "Kolkata",
    "Delhi",
    "Mumbai",
    "Tokyo",
    "London",
    "New York"
];

let database = null;
let worldMap = null;
let mapMarker = null;
let forecastChart = null;

let selectedLocation = null;
let selectedLanguage = localStorage.getItem("rc_language") || "en";

let alertSoundEnabled = false;
let previousAlertIds = new Set();
let firstDisasterLoad = true;

let weatherRefreshTimer = null;
let regionalRefreshTimer = null;


/* =========================================
   LANGUAGE SYSTEM
========================================= */

const TRANSLATIONS = {

    en: {
        dashboard: "Dashboard",
        weather: "Weather",
        worldMap: "World Map",
        disasterAlerts: "Disaster Alerts",
        regionalWeather: "Regional Weather",
        emergencyHelp: "Emergency Help",
        searchWeather: "Search Weather",
        searchLocation: "Enter city, village or location...",
        temperature: "Temperature",
        feelsLike: "Feels Like",
        humidity: "Humidity",
        rainfall: "Rainfall",
        cloudCover: "Cloud Cover",
        windSpeed: "Wind Speed",
        windDirection: "Wind Direction",
        condition: "Weather Condition",
        forecast: "7-Day Weather Forecast",
        loading: "Loading...",
        offline: "Offline Mode",
        online: "Internet Connected",
        noData: "No information available.",
        updated: "Last Updated",
        enableSound: "Enable Alert Sound",
        disableSound: "Disable Alert Sound",
        noAlerts: "No disaster events are currently reported.",
        searchEmergency: "Find Emergency Services",
        hospital: "Hospital",
        clinic: "Clinic",
        fireStation: "Fire Station",
        error: "Something went wrong. Please try again.",
        savedData: "Showing saved offline information.",
        rain: "Rain",
        maximum: "Maximum",
        minimum: "Minimum",
        saved: "Saved data",
        connected: "Connected",
        unavailable: "Unavailable"
    },

    hi: {
        dashboard: "डैशबोर्ड",
        weather: "मौसम",
        worldMap: "विश्व मानचित्र",
        disasterAlerts: "आपदा चेतावनी",
        regionalWeather: "क्षेत्रीय मौसम",
        emergencyHelp: "आपातकालीन सहायता",
        searchWeather: "मौसम खोजें",
        searchLocation: "शहर, गाँव या स्थान का नाम लिखें...",
        temperature: "तापमान",
        feelsLike: "अनुभव तापमान",
        humidity: "नमी",
        rainfall: "वर्षा",
        cloudCover: "बादल",
        windSpeed: "हवा की गति",
        windDirection: "हवा की दिशा",
        condition: "मौसम की स्थिति",
        forecast: "7 दिन का मौसम पूर्वानुमान",
        loading: "लोड हो रहा है...",
        offline: "ऑफलाइन मोड",
        online: "इंटरनेट जुड़ा हुआ है",
        noData: "जानकारी उपलब्ध नहीं है।",
        updated: "अंतिम अपडेट",
        enableSound: "अलर्ट की आवाज चालू करें",
        disableSound: "अलर्ट की आवाज बंद करें",
        noAlerts: "अभी कोई आपदा घटना दर्ज नहीं हुई है।",
        searchEmergency: "आपातकालीन सेवाएँ खोजें",
        hospital: "अस्पताल",
        clinic: "क्लिनिक",
        fireStation: "दमकल केंद्र",
        error: "कुछ समस्या हुई। कृपया दोबारा प्रयास करें।",
        savedData: "सेव की गई पुरानी जानकारी दिखाई जा रही है।",
        rain: "बारिश",
        maximum: "अधिकतम",
        minimum: "न्यूनतम",
        saved: "सेव किया गया डेटा",
        connected: "जुड़ा हुआ",
        unavailable: "उपलब्ध नहीं"
    },

    bn: {
        dashboard: "ড্যাশবোর্ড",
        weather: "আবহাওয়া",
        worldMap: "বিশ্ব মানচিত্র",
        disasterAlerts: "দুর্যোগ সতর্কতা",
        regionalWeather: "আঞ্চলিক আবহাওয়া",
        emergencyHelp: "জরুরি সহায়তা",
        searchWeather: "আবহাওয়া খুঁজুন",
        searchLocation: "শহর বা গ্রামের নাম লিখুন...",
        temperature: "তাপমাত্রা",
        feelsLike: "অনুভূত তাপমাত্রা",
        humidity: "আর্দ্রতা",
        rainfall: "বৃষ্টিপাত",
        cloudCover: "মেঘ",
        windSpeed: "বাতাসের গতি",
        windDirection: "বাতাসের দিক",
        condition: "আবহাওয়ার অবস্থা",
        forecast: "৭ দিনের আবহাওয়ার পূর্বাভাস",
        loading: "লোড হচ্ছে...",
        offline: "অফলাইন মোড",
        online: "ইন্টারনেট সংযুক্ত",
        noData: "তথ্য উপলব্ধ নেই।",
        updated: "শেষ আপডেট",
        enableSound: "সতর্কতার শব্দ চালু করুন",
        disableSound: "সতর্কতার শব্দ বন্ধ করুন",
        noAlerts: "বর্তমানে কোনো দুর্যোগের খবর নেই।",
        searchEmergency: "জরুরি পরিষেবা খুঁজুন",
        hospital: "হাসপাতাল",
        clinic: "ক্লিনিক",
        fireStation: "দমকল কেন্দ্র",
        error: "সমস্যা হয়েছে। আবার চেষ্টা করুন।",
        savedData: "সংরক্ষিত অফলাইন তথ্য দেখানো হচ্ছে।",
        rain: "বৃষ্টি",
        maximum: "সর্বোচ্চ",
        minimum: "সর্বনিম্ন",
        saved: "সংরক্ষিত তথ্য",
        connected: "সংযুক্ত",
        unavailable: "অনুপলব্ধ"
    },

    mr: {
        dashboard: "डॅशबोर्ड",
        weather: "हवामान",
        worldMap: "जागतिक नकाशा",
        disasterAlerts: "आपत्ती सूचना",
        regionalWeather: "प्रादेशिक हवामान",
        emergencyHelp: "आपत्कालीन मदत",
        searchWeather: "हवामान शोधा",
        searchLocation: "शहर किंवा गावाचे नाव लिहा...",
        temperature: "तापमान",
        feelsLike: "जाणवणारे तापमान",
        humidity: "आर्द्रता",
        rainfall: "पाऊस",
        cloudCover: "ढग",
        windSpeed: "वाऱ्याचा वेग",
        windDirection: "वाऱ्याची दिशा",
        condition: "हवामान स्थिती",
        forecast: "७ दिवसांचा हवामान अंदाज",
        loading: "लोड होत आहे...",
        offline: "ऑफलाइन मोड",
        online: "इंटरनेट जोडलेले आहे",
        noData: "माहिती उपलब्ध नाही.",
        updated: "शेवटचे अपडेट",
        enableSound: "अलर्ट आवाज सुरू करा",
        disableSound: "अलर्ट आवाज बंद करा",
        noAlerts: "सध्या कोणतीही आपत्ती नोंदलेली नाही.",
        searchEmergency: "आपत्कालीन सेवा शोधा",
        hospital: "रुग्णालय",
        clinic: "दवाखाना",
        fireStation: "अग्निशमन केंद्र",
        error: "समस्या आली. पुन्हा प्रयत्न करा.",
        savedData: "जतन केलेली माहिती दाखवली जात आहे.",
        rain: "पाऊस",
        maximum: "कमाल",
        minimum: "किमान",
        saved: "जतन केलेला डेटा",
        connected: "जोडलेले",
        unavailable: "उपलब्ध नाही"
    },

    ta: {
        dashboard: "டாஷ்போர்டு",
        weather: "வானிலை",
        worldMap: "உலக வரைபடம்",
        disasterAlerts: "பேரிடர் எச்சரிக்கைகள்",
        regionalWeather: "பிராந்திய வானிலை",
        emergencyHelp: "அவசர உதவி",
        searchWeather: "வானிலையைத் தேடுங்கள்",
        searchLocation: "நகரம் அல்லது கிராமத்தின் பெயரை உள்ளிடவும்...",
        temperature: "வெப்பநிலை",
        feelsLike: "உணரப்படும் வெப்பநிலை",
        humidity: "ஈரப்பதம்",
        rainfall: "மழைப்பொழிவு",
        cloudCover: "மேக மூட்டம்",
        windSpeed: "காற்றின் வேகம்",
        windDirection: "காற்றின் திசை",
        condition: "வானிலை நிலை",
        forecast: "7 நாள் வானிலை முன்னறிவிப்பு",
        loading: "ஏற்றப்படுகிறது...",
        offline: "ஆஃப்லைன் பயன்முறை",
        online: "இணையம் இணைக்கப்பட்டுள்ளது",
        noData: "தகவல் இல்லை.",
        updated: "கடைசியாக புதுப்பிக்கப்பட்டது",
        enableSound: "எச்சரிக்கை ஒலியை இயக்கவும்",
        disableSound: "எச்சரிக்கை ஒலியை நிறுத்தவும்",
        noAlerts: "தற்போது பேரிடர் நிகழ்வுகள் இல்லை.",
        searchEmergency: "அவசர சேவைகளைத் தேடுங்கள்",
        hospital: "மருத்துவமனை",
        clinic: "மருத்துவமனை",
        fireStation: "தீயணைப்பு நிலையம்",
        error: "பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.",
        savedData: "சேமிக்கப்பட்ட தகவல் காட்டப்படுகிறது.",
        rain: "மழை",
        maximum: "அதிகபட்சம்",
        minimum: "குறைந்தபட்சம்",
        saved: "சேமிக்கப்பட்ட தரவு",
        connected: "இணைக்கப்பட்டது",
        unavailable: "கிடைக்கவில்லை"
    },

    te: {
        dashboard: "డాష్‌బోర్డ్",
        weather: "వాతావరణం",
        worldMap: "ప్రపంచ పటం",
        disasterAlerts: "విపత్తు హెచ్చరికలు",
        regionalWeather: "ప్రాంతీయ వాతావరణం",
        emergencyHelp: "అత్యవసర సహాయం",
        searchWeather: "వాతావరణాన్ని వెతకండి",
        searchLocation: "నగరం లేదా గ్రామం పేరు నమోదు చేయండి...",
        temperature: "ఉష్ణోగ్రత",
        feelsLike: "అనుభూతి ఉష్ణోగ్రత",
        humidity: "తేమ",
        rainfall: "వర్షపాతం",
        cloudCover: "మేఘాలు",
        windSpeed: "గాలి వేగం",
        windDirection: "గాలి దిశ",
        condition: "వాతావరణ పరిస్థితి",
        forecast: "7 రోజుల వాతావరణ సూచన",
        loading: "లోడ్ అవుతోంది...",
        offline: "ఆఫ్‌లైన్ మోడ్",
        online: "ఇంటర్నెట్ కనెక్ట్ అయింది",
        noData: "సమాచారం అందుబాటులో లేదు.",
        updated: "చివరిగా నవీకరించబడింది",
        enableSound: "హెచ్చరిక శబ్దాన్ని ప్రారంభించండి",
        disableSound: "హెచ్చరిక శబ్దాన్ని ఆపండి",
        noAlerts: "ప్రస్తుతం విపత్తు సంఘటనలు లేవు.",
        searchEmergency: "అత్యవసర సేవలను వెతకండి",
        hospital: "ఆసుపత్రి",
        clinic: "క్లినిక్",
        fireStation: "అగ్నిమాపక కేంద్రం",
        error: "లోపం ఏర్పడింది. మళ్లీ ప్రయత్నించండి.",
        savedData: "సేవ్ చేసిన సమాచారం చూపబడుతోంది.",
        rain: "వర్షం",
        maximum: "గరిష్ఠం",
        minimum: "కనిష్ఠం",
        saved: "సేవ్ చేసిన డేటా",
        connected: "కనెక్ట్ అయింది",
        unavailable: "అందుబాటులో లేదు"
    },

    gu: {
        dashboard: "ડેશબોર્ડ",
        weather: "હવામાન",
        worldMap: "વિશ્વ નકશો",
        disasterAlerts: "આપત્તિ ચેતવણીઓ",
        regionalWeather: "પ્રાદેશિક હવામાન",
        emergencyHelp: "કટોકટી સહાય",
        searchWeather: "હવામાન શોધો",
        searchLocation: "શહેર અથવા ગામનું નામ લખો...",
        temperature: "તાપમાન",
        feelsLike: "અનુભવાતું તાપમાન",
        humidity: "ભેજ",
        rainfall: "વરસાદ",
        cloudCover: "વાદળો",
        windSpeed: "પવનની ઝડપ",
        windDirection: "પવનની દિશા",
        condition: "હવામાનની સ્થિતિ",
        forecast: "7 દિવસની હવામાન આગાહી",
        loading: "લોડ થઈ રહ્યું છે...",
        offline: "ઑફલાઇન મોડ",
        online: "ઇન્ટરનેટ જોડાયેલ છે",
        noData: "માહિતી ઉપલબ્ધ નથી.",
        updated: "છેલ્લે અપડેટ",
        enableSound: "ચેતવણીનો અવાજ ચાલુ કરો",
        disableSound: "ચેતવણીનો અવાજ બંધ કરો",
        noAlerts: "હાલમાં કોઈ આપત્તિ નોંધાઈ નથી.",
        searchEmergency: "કટોકટી સેવાઓ શોધો",
        hospital: "હોસ્પિટલ",
        clinic: "ક્લિનિક",
        fireStation: "ફાયર સ્ટેશન",
        error: "સમસ્યા આવી. ફરી પ્રયાસ કરો.",
        savedData: "સાચવેલી માહિતી બતાવવામાં આવી રહી છે.",
        rain: "વરસાદ",
        maximum: "મહત્તમ",
        minimum: "લઘુત્તમ",
        saved: "સાચવેલ ડેટા",
        connected: "જોડાયેલ",
        unavailable: "ઉપલબ્ધ નથી"
    },

    pa: {
        dashboard: "ਡੈਸ਼ਬੋਰਡ",
        weather: "ਮੌਸਮ",
        worldMap: "ਵਿਸ਼ਵ ਨਕਸ਼ਾ",
        disasterAlerts: "ਆਫ਼ਤ ਚੇਤਾਵਨੀਆਂ",
        regionalWeather: "ਖੇਤਰੀ ਮੌਸਮ",
        emergencyHelp: "ਐਮਰਜੈਂਸੀ ਸਹਾਇਤਾ",
        searchWeather: "ਮੌਸਮ ਖੋਜੋ",
        searchLocation: "ਸ਼ਹਿਰ ਜਾਂ ਪਿੰਡ ਦਾ ਨਾਮ ਲਿਖੋ...",
        temperature: "ਤਾਪਮਾਨ",
        feelsLike: "ਮਹਿਸੂਸ ਤਾਪਮਾਨ",
        humidity: "ਨਮੀ",
        rainfall: "ਮੀਂਹ",
        cloudCover: "ਬੱਦਲ",
        windSpeed: "ਹਵਾ ਦੀ ਗਤੀ",
        windDirection: "ਹਵਾ ਦੀ ਦਿਸ਼ਾ",
        condition: "ਮੌਸਮ ਦੀ ਸਥਿਤੀ",
        forecast: "7 ਦਿਨਾਂ ਦਾ ਮੌਸਮ ਅਨੁਮਾਨ",
        loading: "ਲੋਡ ਹੋ ਰਿਹਾ ਹੈ...",
        offline: "ਆਫ਼ਲਾਈਨ ਮੋਡ",
        online: "ਇੰਟਰਨੈੱਟ ਜੁੜਿਆ ਹੋਇਆ ਹੈ",
        noData: "ਜਾਣਕਾਰੀ ਉਪਲਬਧ ਨਹੀਂ ਹੈ।",
        updated: "ਆਖਰੀ ਅਪਡੇਟ",
        enableSound: "ਚੇਤਾਵਨੀ ਦੀ ਆਵਾਜ਼ ਚਾਲੂ ਕਰੋ",
        disableSound: "ਚੇਤਾਵਨੀ ਦੀ ਆਵਾਜ਼ ਬੰਦ ਕਰੋ",
        noAlerts: "ਇਸ ਵੇਲੇ ਕੋਈ ਆਫ਼ਤ ਦਰਜ ਨਹੀਂ ਹੈ।",
        searchEmergency: "ਐਮਰਜੈਂਸੀ ਸੇਵਾਵਾਂ ਲੱਭੋ",
        hospital: "ਹਸਪਤਾਲ",
        clinic: "ਕਲੀਨਿਕ",
        fireStation: "ਫਾਇਰ ਸਟੇਸ਼ਨ",
        error: "ਸਮੱਸਿਆ ਆਈ। ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।",
        savedData: "ਸੰਭਾਲੀ ਜਾਣਕਾਰੀ ਦਿਖਾਈ ਜਾ ਰਹੀ ਹੈ।",
        rain: "ਮੀਂਹ",
        maximum: "ਵੱਧ ਤੋਂ ਵੱਧ",
        minimum: "ਘੱਟ ਤੋਂ ਘੱਟ",
        saved: "ਸੰਭਾਲਿਆ ਡਾਟਾ",
        connected: "ਜੁੜਿਆ ਹੋਇਆ",
        unavailable: "ਉਪਲਬਧ ਨਹੀਂ"
    },

    ur: {
        dashboard: "ڈیش بورڈ",
        weather: "موسم",
        worldMap: "عالمی نقشہ",
        disasterAlerts: "آفات کی وارننگ",
        regionalWeather: "علاقائی موسم",
        emergencyHelp: "ہنگامی مدد",
        searchWeather: "موسم تلاش کریں",
        searchLocation: "شہر یا گاؤں کا نام لکھیں...",
        temperature: "درجہ حرارت",
        feelsLike: "محسوس ہونے والا درجہ حرارت",
        humidity: "نمی",
        rainfall: "بارش",
        cloudCover: "بادل",
        windSpeed: "ہوا کی رفتار",
        windDirection: "ہوا کی سمت",
        condition: "موسم کی صورتحال",
        forecast: "7 دن کی موسم کی پیش گوئی",
        loading: "لوڈ ہو رہا ہے...",
        offline: "آف لائن موڈ",
        online: "انٹرنیٹ منسلک ہے",
        noData: "معلومات دستیاب نہیں ہیں۔",
        updated: "آخری اپ ڈیٹ",
        enableSound: "انتباہی آواز آن کریں",
        disableSound: "انتباہی آواز بند کریں",
        noAlerts: "فی الحال کوئی آفت رپورٹ نہیں ہوئی۔",
        searchEmergency: "ہنگامی خدمات تلاش کریں",
        hospital: "ہسپتال",
        clinic: "کلینک",
        fireStation: "فائر اسٹیشن",
        error: "مسئلہ پیش آیا۔ دوبارہ کوشش کریں۔",
        savedData: "محفوظ شدہ معلومات دکھائی جا رہی ہیں۔",
        rain: "بارش",
        maximum: "زیادہ سے زیادہ",
        minimum: "کم سے کم",
        saved: "محفوظ ڈیٹا",
        connected: "منسلک",
        unavailable: "دستیاب نہیں"
    }
};


function t(key) {
    return TRANSLATIONS[selectedLanguage]?.[key]
        || TRANSLATIONS.en[key]
        || key;
}


function applyLanguage() {

    const selector = $("languageSelect");

    if (selector) {
        selectedLanguage = selector.value || "en";
    }

    localStorage.setItem("rc_language", selectedLanguage);

    document.documentElement.lang = selectedLanguage;

    const mapping = {
        "#dashboardSection": "dashboard",
        "#weatherSection": "weather",
        "#mapSection": "worldMap",
        "#alertsSection": "disasterAlerts",
        "#regionalSection": "regionalWeather",
        "#emergencySection": "emergencyHelp"
    };

    document.querySelectorAll(".main-navigation a").forEach(link => {
        const key = mapping[link.getAttribute("href")];

        if (key) link.textContent = t(key);
    });

    if ($("weatherSearchButton")) {
        $("weatherSearchButton").textContent = t("searchWeather");
    }

    if ($("weatherSearch")) {
        $("weatherSearch").placeholder = t("searchLocation");
    }

    if ($("soundToggleButton")) {
        $("soundToggleButton").textContent = alertSoundEnabled
            ? t("disableSound")
            : t("enableSound");
    }

    if ($("forecastSection")) {
        const heading = $("forecastSection").querySelector("h2");

        if (heading) heading.textContent = t("forecast");
    }

    updateConnectionStatus();
    updateClock();

    if (selectedLocation) {
        getOfflineData(getWeatherKey(selectedLocation)).then(saved => {
            if (saved?.data) displayWeather(saved.data, !navigator.onLine);
        });
    }
}


/* =========================================
   INDEXEDDB
========================================= */

function openDatabase() {

    return new Promise((resolve, reject) => {

        if (!("indexedDB" in window)) {
            reject(new Error("IndexedDB not supported"));
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = event => {

            const db = event.target.result;

            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, {
                    keyPath: "key"
                });
            }
        };

        request.onsuccess = event => {
            database = event.target.result;
            resolve(database);
        };

        request.onerror = () => reject(request.error);
    });
}


function saveOfflineData(key, data) {

    if (!database) return Promise.resolve(false);

    return new Promise(resolve => {

        try {

            const transaction = database.transaction(
                STORE_NAME,
                "readwrite"
            );

            transaction.objectStore(STORE_NAME).put({
                key,
                data,
                savedAt: new Date().toISOString()
            });

            transaction.oncomplete = () => resolve(true);
            transaction.onerror = () => resolve(false);
            transaction.onabort = () => resolve(false);

        } catch {
            resolve(false);
        }
    });
}


function getOfflineData(key) {

    if (!database) return Promise.resolve(null);

    return new Promise(resolve => {

        try {

            const transaction = database.transaction(
                STORE_NAME,
                "readonly"
            );

            const request = transaction.objectStore(STORE_NAME).get(key);

            request.onsuccess = () => resolve(request.result || null);
            request.onerror = () => resolve(null);

        } catch {
            resolve(null);
        }
    });
}


function getAllOfflineData() {

    if (!database) return Promise.resolve([]);

    return new Promise(resolve => {

        try {

            const transaction = database.transaction(
                STORE_NAME,
                "readonly"
            );

            const request = transaction.objectStore(STORE_NAME).getAll();

            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => resolve([]);

        } catch {
            resolve([]);
        }
    });
}


/* =========================================
   CONNECTION STATUS
========================================= */

function updateConnectionStatus() {

    const online = navigator.onLine;

    if ($("connectionStatus")) {
        $("connectionStatus").textContent =
            online ? t("online") : t("offline");

        $("connectionStatus").style.color =
            online ? "#4ade80" : "#f87171";
    }

    if ($("offlineNotice")) {
        $("offlineNotice").hidden = online;
    }

    if (!online && $("offlineLastUpdated")) {
        $("offlineLastUpdated").textContent = t("savedData");
    }
}


window.addEventListener("online", async () => {

    updateConnectionStatus();

    await refreshAllOnlineData();

    loadSourceStatus();
});


window.addEventListener("offline", () => {

    updateConnectionStatus();

    loadSavedWeather();
    loadDisasters();
    loadEarthquakes();
    loadRegionalWeather();
});


/* =========================================
   DATE AND TIME
========================================= */

function updateClock() {

    const now = new Date();

    if ($("currentDate")) {
        $("currentDate").textContent =
            now.toLocaleDateString(selectedLanguage, {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric"
            });
    }

    if ($("currentTime")) {
        $("currentTime").textContent =
            now.toLocaleTimeString(selectedLanguage);
    }
}


/* =========================================
   API HELPER
========================================= */

async function apiRequest(endpoint, params = {}) {

    if (!navigator.onLine) {
        throw new Error("Internet connection is unavailable.");
    }

    const url = new URL(API + endpoint, window.location.origin);

    Object.entries(params).forEach(([key, value]) => {

        if (value !== undefined && value !== null) {
            url.searchParams.set(key, value);
        }
    });

    const controller = new AbortController();

    const timeout = setTimeout(() => controller.abort(), 25000);

    try {

        const response = await fetch(url, {
            method: "GET",
            headers: {
                Accept: "application/json"
            },
            signal: controller.signal
        });

        let result;

        try {
            result = await response.json();
        } catch {
            result = {};
        }

        if (!response.ok) {
            throw new Error(
                result.error || `Server error: ${response.status}`
            );
        }

        if (result.error) {
            throw new Error(result.error);
        }

        return result;

    } catch (error) {

        if (error.name === "AbortError") {
            throw new Error("Request timed out. Please try again.");
        }

        throw error;

    } finally {
        clearTimeout(timeout);
    }
}


/* =========================================
   GEOCODING
========================================= */

async function searchLocation(query) {

    if (!query || !query.trim()) {
        throw new Error("Please enter a location.");
    }

    const data = await apiRequest("/api/geocode", {
        q: query.trim()
    });

    let locations = [];

    if (Array.isArray(data)) {
        locations = data;
    } else if (Array.isArray(data.results)) {
        locations = data.results;
    } else if (data.result) {
        locations = [data.result];
    } else if (data.latitude !== undefined) {
        locations = [data];
    }

    if (!locations.length) {
        throw new Error("Location not found.");
    }

    const place = locations[0];

    const latitude = Number(place.latitude ?? place.lat);
    const longitude = Number(
        place.longitude ?? place.lon ?? place.lng
    );

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        throw new Error("Invalid location coordinates.");
    }

    return {
        name: place.name || place.display_name || query,
        country: place.country || "",
        admin1: place.admin1 || "",
        latitude,
        longitude
    };
}


/* =========================================
   WEATHER
========================================= */

function getWeatherKey(location) {

    return `weather_${location.latitude.toFixed(3)}_${location.longitude.toFixed(3)}`;
}


async function fetchWeather(location) {

    const data = await apiRequest("/api/weather", {
        lat: location.latitude,
        lon: location.longitude
    });

    const weather = data.weather || data.data || data;

    return {
        ...weather,
        location: data.location || location,
        updated_at: data.updated_at || new Date().toISOString()
    };
}


function getCurrentWeather(weather) {
    return weather.current || weather.current_weather || {};
}


function getDailyForecast(weather) {

    if (Array.isArray(weather.daily)) return weather.daily;

    if (!weather.daily?.time) return [];

    const daily = weather.daily;

    return daily.time.map((date, index) => ({
        date,
        temperature_2m_max: daily.temperature_2m_max?.[index],
        temperature_2m_min: daily.temperature_2m_min?.[index],
        precipitation_sum: daily.precipitation_sum?.[index],
        precipitation_probability_max:
            daily.precipitation_probability_max?.[index],
        wind_speed_10m_max: daily.wind_speed_10m_max?.[index],
        weather_code: daily.weather_code?.[index],
        sunrise: daily.sunrise?.[index],
        sunset: daily.sunset?.[index]
    }));
}


function getWeatherCondition(code) {

    const conditions = {
        0: "Clear Sky",
        1: "Mainly Clear",
        2: "Partly Cloudy",
        3: "Overcast",
        45: "Fog",
        48: "Depositing Rime Fog",
        51: "Light Drizzle",
        53: "Moderate Drizzle",
        55: "Dense Drizzle",
        61: "Light Rain",
        63: "Moderate Rain",
        65: "Heavy Rain",
        71: "Light Snow",
        73: "Moderate Snow",
        75: "Heavy Snow",
        80: "Rain Showers",
        81: "Moderate Rain Showers",
        82: "Heavy Rain Showers",
        95: "Thunderstorm",
        96: "Thunderstorm with Hail",
        99: "Severe Thunderstorm"
    };

    return conditions[code] || "Weather Information";
}


function getWeatherEmoji(code) {

    const icons = {
        0: "☀️",
        1: "🌤️",
        2: "⛅",
        3: "☁️",
        45: "🌫️",
        48: "🌫️",
        51: "🌦️",
        53: "🌦️",
        55: "🌧️",
        61: "🌧️",
        63: "🌧️",
        65: "🌧️",
        71: "❄️",
        73: "❄️",
        75: "❄️",
        80: "🌦️",
        81: "🌧️",
        82: "⛈️",
        95: "⛈️",
        96: "⛈️",
        99: "⛈️"
    };

    return icons[code] || "🌡️";
}


function getWindDirection(degrees) {

    if (!Number.isFinite(Number(degrees))) return "--";

    const directions = [
        "N", "NE", "E", "SE",
        "S", "SW", "W", "NW"
    ];

    return directions[
        Math.round(Number(degrees) / 45) % 8
    ];
}


function displayWeather(weather, offline = false) {

    const current = getCurrentWeather(weather);
    const location = weather.location || selectedLocation || {};

    const temperature =
        current.temperature_2m ?? current.temperature;

    const feelsLike =
        current.apparent_temperature ?? current.feels_like;

    const humidity =
        current.relative_humidity_2m ?? current.humidity;

    const rainfall =
        current.precipitation ?? current.rain ?? 0;

    const cloud =
        current.cloud_cover ?? current.cloudcover;

    const wind =
        current.wind_speed_10m ?? current.windspeed;

    const direction =
        current.wind_direction_10m ?? current.winddirection;

    if ($("currentLocation")) {
        $("currentLocation").textContent = [
            location.name,
            location.admin1,
            location.country
        ].filter(Boolean).join(", ");
    }

    const values = {
        temperatureValue: temperature !== undefined
            ? `${temperature}°C` : "--°C",

        feelsLikeValue: feelsLike !== undefined
            ? `${feelsLike}°C` : "--°C",

        humidityValue: humidity !== undefined
            ? `${humidity}%` : "--%",

        rainfallValue: `${rainfall} mm`,

        cloudValue: cloud !== undefined
            ? `${cloud}%` : "--%",

        windValue: wind !== undefined
            ? `${wind} km/h` : "-- km/h",

        windDirectionValue: getWindDirection(direction),

        conditionValue: current.condition
            || getWeatherCondition(
                current.weather_code ?? current.weathercode
            )
    };

    Object.entries(values).forEach(([id, value]) => {
        if ($(id)) $(id).textContent = value;
    });

    const daily = getDailyForecast(weather);

    if (daily.length) {

        if ($("sunriseValue")) {
            $("sunriseValue").textContent =
                daily[0].sunrise || "--";
        }

        if ($("sunsetValue")) {
            $("sunsetValue").textContent =
                daily[0].sunset || "--";
        }
    }

    if ($("lastUpdated")) {

        const updated = offline
            ? weather.savedAt || weather.updated_at
            : weather.updated_at;

        $("lastUpdated").textContent = updated
            ? `${offline ? t("saved") + ": " : ""}${new Date(updated).toLocaleString()}`
            : "--";
    }

    if (!navigator.onLine && $("offlineLastUpdated")) {
        $("offlineLastUpdated").textContent =
            weather.savedAt
                ? `${t("saved")}: ${new Date(weather.savedAt).toLocaleString()}`
                : t("savedData");
    }

    displayForecast(daily);
}


/* =========================================
   FORECAST
========================================= */

function displayForecast(days) {

    const container = $("forecastCards");

    if (!container) return;

    if (!days.length) {
        container.textContent = t("noData");
        return;
    }

    container.replaceChildren();

    days.slice(0, 7).forEach(day => {

        const date = day.date || day.time;

        const card = document.createElement("div");
        card.className = "forecast-card";

        const heading = document.createElement("h4");

        heading.textContent = date
            ? new Date(date + "T12:00:00").toLocaleDateString(
                selectedLanguage,
                { weekday: "short", day: "numeric" }
            )
            : "--";

        const icon = document.createElement("div");
        icon.className = "forecast-icon";
        icon.textContent = getWeatherEmoji(
            day.weather_code ?? day.weathercode
        );

        const condition = document.createElement("p");
        condition.textContent = getWeatherCondition(
            day.weather_code ?? day.weathercode
        );

        const temperature = document.createElement("strong");

        const max = day.temperature_2m_max ?? "--";
        const min = day.temperature_2m_min ?? "--";

        temperature.textContent = `${max}° / ${min}°`;

        const rain = document.createElement("p");
        rain.textContent =
            `${t("rain")}: ${day.precipitation_sum ?? 0} mm`;

        card.append(heading, icon, condition, temperature, rain);
        container.appendChild(card);
    });

    displayForecastChart(days);
}


function displayForecastChart(days) {

    const canvas = $("forecastChart");

    if (!canvas || typeof Chart === "undefined") return;

    const selectedDays = days.slice(0, 7);

    const labels = selectedDays.map(day => day.date || day.time || "");

    const maximum = selectedDays.map(day =>
        day.temperature_2m_max ?? null
    );

    const minimum = selectedDays.map(day =>
        day.temperature_2m_min ?? null
    );

    if (forecastChart) forecastChart.destroy();

    forecastChart = new Chart(canvas, {

        type: "line",

        data: {
            labels,
            datasets: [
                {
                    label: "Maximum Temperature °C",
                    data: maximum,
                    borderColor: "#f97316",
                    tension: 0.35
                },
                {
                    label: "Minimum Temperature °C",
                    data: minimum,
                    borderColor: "#38bdf8",
                    tension: 0.35
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    labels: { color: "#dbeafe" }
                }
            },

            scales: {
                x: {
                    ticks: { color: "#a9b9cc" },
                    grid: { color: "rgba(255,255,255,0.06)" }
                },
                y: {
                    ticks: { color: "#a9b9cc" },
                    grid: { color: "rgba(255,255,255,0.06)" }
                }
            }
        }
    });
}


/* =========================================
   WEATHER SEARCH AND OFFLINE FALLBACK
========================================= */

async function loadWeatherForLocation(location) {

    selectedLocation = location;

    const key = getWeatherKey(location);

    if (!navigator.onLine) {

        const saved = await getOfflineData(key);

        if (saved?.data) {
            displayWeather({
                ...saved.data,
                savedAt: saved.savedAt
            }, true);

            return;
        }

        throw new Error("इस स्थान का कोई सेव किया हुआ मौसम डेटा नहीं है।");
    }

    try {

        const weather = await fetchWeather(location);

        weather.location = location;

        await saveOfflineData(key, weather);

        displayWeather(weather);

    } catch (error) {

        const saved = await getOfflineData(key);

        if (saved?.data) {

            displayWeather({
                ...saved.data,
                savedAt: saved.savedAt
            }, true);

            return;
        }

        throw error;
    }
}


async function handleWeatherSearch() {

    const query = $("weatherSearch")?.value.trim();

    if (!query) {
        alert("Please enter a city or village name.");
        return;
    }

    const button = $("weatherSearchButton");

    try {

        if (button) {
            button.disabled = true;
            button.textContent = t("loading");
        }

        const location = await searchLocation(query);

        await loadWeatherForLocation(location);

    } catch (error) {
        showError("currentWeather", error.message);

    } finally {

        if (button) {
            button.disabled = false;
            button.textContent = t("searchWeather");
        }
    }
}


async function loadSavedWeather() {

    if (selectedLocation) {

        const saved = await getOfflineData(
            getWeatherKey(selectedLocation)
        );

        if (saved?.data) {

            displayWeather({
                ...saved.data,
                savedAt: saved.savedAt
            }, true);

            return;
        }
    }

    const records = await getAllOfflineData();

    const record = records.find(item =>
        item.key.startsWith("weather_")
    );

    if (record?.data) {

        selectedLocation = record.data.location || null;

        displayWeather({
            ...record.data,
            savedAt: record.savedAt
        }, true);
    }
}


/* =========================================
   AUTOMATIC REFRESH
========================================= */

async function refreshAllOnlineData() {

    if (!navigator.onLine) return;

    if (selectedLocation) {

        try {
            await loadWeatherForLocation(selectedLocation);
        } catch (error) {
            console.warn("Weather refresh failed:", error);
        }
    }

    await loadDisasters();
    await loadEarthquakes();
}


function startRefreshTimers() {

    clearInterval(weatherRefreshTimer);
    clearInterval(regionalRefreshTimer);

    weatherRefreshTimer = setInterval(() => {

        if (navigator.onLine) {
            refreshAllOnlineData();
            loadSourceStatus();
        }

    }, WEATHER_REFRESH);

    regionalRefreshTimer = setInterval(() => {

        if (navigator.onLine) {
            loadRegionalWeather();
        }

    }, REGIONAL_REFRESH);
}


/* =========================================
   WORLD MAP
========================================= */

function initializeMap() {

    if (!$("worldMap") || typeof L === "undefined") return;

    worldMap = L.map("worldMap", {
        zoomControl: true,
        worldCopyJump: true
    }).setView([22.5, 82.0], 4);

    L.tileLayer(
        "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
        {
            attribution:
                '&copy; OpenStreetMap contributors &copy; CARTO',
            subdomains: "abcd",
            maxZoom: 19
        }
    ).addTo(worldMap);

    worldMap.on("click", async event => {

        const location = {
            name: "Selected Map Location",
            latitude: event.latlng.lat,
            longitude: event.latlng.lng
        };

        await selectMapLocation(location);
    });
}


async function selectMapLocation(location) {

    if (!worldMap) return;

    selectedLocation = location;

    worldMap.setView(
        [location.latitude, location.longitude],
        8
    );

    if (mapMarker) worldMap.removeLayer(mapMarker);

    mapMarker = L.marker([
        location.latitude,
        location.longitude
    ]).addTo(worldMap);

    mapMarker.bindPopup(
        `<b>${escapeHTML(location.name)}</b><br>Loading weather...`
    ).openPopup();

    if ($("mapDetails")) {
        $("mapDetails").textContent =
            `Selected: ${location.name} (${location.latitude.toFixed(3)}, ${location.longitude.toFixed(3)})`;
    }

    try {

        await loadWeatherForLocation(location);

        const saved = await getOfflineData(getWeatherKey(location));

        if (saved?.data && mapMarker) {

            const current = getCurrentWeather(saved.data);

            mapMarker.setPopupContent(
                `<b>${escapeHTML(location.name)}</b><br>` +
                `Temperature: ${current.temperature_2m ?? "--"}°C`
            );
        }

    } catch (error) {

        if (mapMarker) {
            mapMarker.setPopupContent(
                `<b>${escapeHTML(location.name)}</b><br>Weather unavailable`
            );
        }

        if ($("mapDetails")) {
            $("mapDetails").textContent = error.message;
        }
    }
}


async function handleMapSearch() {

    const query = $("mapSearch")?.value.trim();

    if (!query) return;

    try {

        const location = await searchLocation(query);

        await selectMapLocation(location);

    } catch (error) {
        showError("mapDetails", error.message);
    }
}


function resetMap() {

    if (!worldMap) return;

    if (mapMarker) {
        worldMap.removeLayer(mapMarker);
        mapMarker = null;
    }

    worldMap.setView([22.5, 82.0], 4);

    if ($("mapDetails")) {
        $("mapDetails").textContent =
            "Click anywhere on the map to explore weather information.";
    }
}


/* =========================================
   DISASTER ALERTS
========================================= */

function getDisasterEvents(data) {

    if (Array.isArray(data)) return data;
    if (Array.isArray(data.events)) return data.events;
    if (Array.isArray(data.features)) return data.features;

    return [];
}


function getDisasterId(event) {

    return String(
        event.id
        || event.title
        || event.properties?.title
        || JSON.stringify(event)
    );
}


async function loadDisasters() {

    const container = $("disasterAlerts");

    if (!container) return;

    if (!navigator.onLine) {

        const saved = await getOfflineData("disasters");

        if (saved?.data) {
            displayDisasters(saved.data, true);
        } else {
            container.textContent = t("noData");
        }

        return;
    }

    try {

        const data = await apiRequest("/api/disasters");

        await saveOfflineData("disasters", data);

        displayDisasters(data, false);

        checkForNewDisasters(data);

    } catch (error) {

        const saved = await getOfflineData("disasters");

        if (saved?.data) {
            displayDisasters(saved.data, true);
        } else {
            showError("disasterAlerts", error.message);
        }
    }
}


function checkForNewDisasters(data) {

    const events = getDisasterEvents(data);

    const currentIds = new Set(
        events.map(getDisasterId)
    );

    if (firstDisasterLoad) {

        previousAlertIds = currentIds;
        firstDisasterLoad = false;

        return;
    }

    const newEvents = events.filter(event =>
        !previousAlertIds.has(getDisasterId(event))
    );

    if (newEvents.length) {

        const event = newEvents[0];

        const title =
            event.title
            || event.properties?.title
            || "New Disaster Event";

        if (alertSoundEnabled) {
            playAlertSound();
        }

        sendBrowserNotification(
            "RuralConnect AI - New Alert",
            title
        );
    }

    previousAlertIds = currentIds;
}


function displayDisasters(data, offline = false) {

    const container = $("disasterAlerts");

    if (!container) return;

    container.replaceChildren();

    const events = getDisasterEvents(data);

    if (!events.length) {

        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent = t("noAlerts");

        container.appendChild(message);

        return;
    }

    events.forEach(event => {

        const properties = event.properties || event;

        const title =
            properties.title || event.title || "Disaster Event";

        const description =
            properties.description
            || event.description
            || "Event information available.";

        const category =
            event.categories?.[0]?.title
            || event.category
            || "Disaster";

        const date =
            properties.date
            || properties.updated
            || event.date
            || "";

        const card = document.createElement("article");
        card.className = "alert-card severity-moderate";

        const heading = document.createElement("h3");
        heading.textContent = `⚠️ ${title}`;

        const categoryText = document.createElement("p");
        categoryText.textContent = `Category: ${category}`;

        const descriptionText = document.createElement("p");
        descriptionText.textContent = description;

        const dateText = document.createElement("p");
        dateText.textContent = date
            ? `Date: ${new Date(date).toLocaleString()}`
            : "Date: Not available";

        const status = document.createElement("span");
        status.className = "alert-severity";
        status.textContent = offline ? "SAVED DATA" : "REPORTED EVENT";

        card.append(
            heading,
            categoryText,
            descriptionText,
            dateText,
            status
        );

        container.appendChild(card);
    });
}


/* =========================================
   EARTHQUAKES
========================================= */

async function loadEarthquakes() {

    const container = $("earthquakeList");

    if (!container) return;

    if (!navigator.onLine) {

        const saved = await getOfflineData("earthquakes");

        if (saved?.data) {
            displayEarthquakes(saved.data);
        } else {
            container.textContent = t("noData");
        }

        return;
    }

    try {

        const data = await apiRequest("/api/earthquakes");

        await saveOfflineData("earthquakes", data);

        displayEarthquakes(data);

    } catch (error) {

        const saved = await getOfflineData("earthquakes");

        if (saved?.data) {
            displayEarthquakes(saved.data);
        } else {
            showError("earthquakeList", error.message);
        }
    }
}


function displayEarthquakes(data) {

    const container = $("earthquakeList");

    if (!container) return;

    container.replaceChildren();

    const features = data.features || [];

    if (!features.length) {

        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent = "No recent earthquake records.";

        container.appendChild(message);

        return;
    }

    features.slice(0, 12).forEach(feature => {

        const properties = feature.properties || {};

        const card = document.createElement("div");
        card.className = "earthquake-card";

        const heading = document.createElement("h4");
        heading.textContent =
            `Magnitude ${properties.mag ?? "Unknown"}`;

        const description = document.createElement("p");
        description.textContent =
            properties.place || "Unknown location";

        const date = document.createElement("p");
        date.textContent = properties.time
            ? new Date(properties.time).toLocaleString()
            : "Time unavailable";

        card.append(heading, description, date);
        container.appendChild(card);
    });
}


/* =========================================
   ALERT SOUND
========================================= */

function playAlertSound() {

    if (!alertSoundEnabled) return;

    try {

        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return;

        const context = new AudioContextClass();

        const oscillator = context.createOscillator();
        const gain = context.createGain();

        oscillator.type = "sine";

        oscillator.frequency.setValueAtTime(
            880,
            context.currentTime
        );

        oscillator.frequency.setValueAtTime(
            660,
            context.currentTime + 1
        );

        oscillator.frequency.setValueAtTime(
            880,
            context.currentTime + 2
        );

        gain.gain.setValueAtTime(
            0.12,
            context.currentTime
        );

        gain.gain.setValueAtTime(
            0.12,
            context.currentTime + 2.8
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            context.currentTime + 3
        );

        oscillator.connect(gain);
        gain.connect(context.destination);

        oscillator.start();
        oscillator.stop(context.currentTime + 3);

        oscillator.onended = () => context.close();

    } catch (error) {
        console.warn("Alert sound unavailable:", error);
    }
}


async function toggleAlertSound() {

    alertSoundEnabled = !alertSoundEnabled;

    if (alertSoundEnabled) {

        if ("Notification" in window
            && Notification.permission === "default") {

            try {
                await Notification.requestPermission();
            } catch (error) {
                console.warn("Notification permission unavailable.");
            }
        }

        playAlertSound();
    }

    if ($("soundToggleButton")) {
        $("soundToggleButton").textContent =
            alertSoundEnabled
                ? t("disableSound")
                : t("enableSound");
    }

    if ($("soundStatus")) {
        $("soundStatus").textContent =
            alertSoundEnabled
                ? "Alert sound enabled."
                : "Alert sound disabled.";
    }
}


/* =========================================
   BROWSER NOTIFICATIONS
========================================= */

async function sendBrowserNotification(title, body) {

    if (!("Notification" in window)) return;

    if (Notification.permission !== "granted") return;

    try {

        if ("serviceWorker" in navigator) {

            const registration = await navigator.serviceWorker.ready;

            await registration.showNotification(title, {
                body,
                icon: "/static/logo.svg",
                tag: "ruralconnect-alert",
                renotify: true
            });

        } else {

            new Notification(title, {
                body,
                icon: "/static/logo.svg"
            });
        }

    } catch (error) {
        console.warn("Notification unavailable:", error);
    }
}


/* =========================================
   REGIONAL WEATHER
========================================= */

async function loadRegionalWeather() {

    const container = $("regionalWeather");

    if (!container) return;

    if (!navigator.onLine) {

        const saved = await getOfflineData("regional");

        if (saved?.data) {
            displayRegionalWeather(saved.data, true);
        } else {
            container.textContent = t("noData");
        }

        return;
    }

    const results = [];

    for (const city of WORLD_CITIES) {

        try {

            const location = await searchLocation(city);
            const weather = await fetchWeather(location);

            weather.location = location;

            results.push({
                location,
                weather
            });

            await saveOfflineData(
                getWeatherKey(location),
                weather
            );

        } catch (error) {
            console.warn(`Regional weather unavailable: ${city}`, error);
        }
    }

    if (results.length) {

        await saveOfflineData("regional", results);

        displayRegionalWeather(results);
    }
}


function displayRegionalWeather(results, offline = false) {

    const container = $("regionalWeather");

    if (!container) return;

    container.replaceChildren();

    results.forEach(item => {

        const current = getCurrentWeather(item.weather);

        const card = document.createElement("div");
        card.className = "regional-card";

        const heading = document.createElement("h3");
        heading.textContent = item.location.name;

        const temperature = document.createElement("strong");
        temperature.textContent =
            `${current.temperature_2m ?? "--"}°C`;

        const condition = document.createElement("p");
        condition.textContent = getWeatherCondition(
            current.weather_code
        );

        const humidity = document.createElement("p");
        humidity.textContent =
            `Humidity: ${current.relative_humidity_2m ?? "--"}%`;

        const savedLabel = document.createElement("small");

        if (offline) {
            savedLabel.textContent = "Saved offline data";
        }

        card.append(
            heading,
            temperature,
            condition,
            humidity,
            savedLabel
        );

        container.appendChild(card);
    });
}


/* =========================================
   QUICK CITY BUTTONS
========================================= */

async function handleQuickCity(city) {

    try {

        const location = await searchLocation(city);

        await loadWeatherForLocation(location);

        if (worldMap) {
            await selectMapLocation(location);
        }

    } catch (error) {
        alert(`Could not load weather for ${city}: ${error.message}`);
    }
}


/* =========================================
   EMERGENCY SERVICES
========================================= */

async function handleEmergencySearch() {

    const query = $("emergencySearch")?.value.trim();

    if (!query) {
        alert("Please enter a location.");
        return;
    }

    const container = $("emergencyResults");

    if (container) {
        container.textContent = t("loading");
    }

    try {

        if (!navigator.onLine) {
            throw new Error(
                "Emergency search needs an internet connection."
            );
        }

        const location = await searchLocation(query);

        const data = await apiRequest("/api/emergency", {
            lat: location.latitude,
            lon: location.longitude
        });

        displayEmergencyServices(data);

    } catch (error) {

        showError(
            "emergencyResults",
            `${error.message}. Emergency service search may be temporarily unavailable.`
        );
    }
}


function displayEmergencyServices(data) {

    const container = $("emergencyResults");

    if (!container) return;

    container.replaceChildren();

    let services = [];

    if (Array.isArray(data)) {
        services = data;
    } else if (Array.isArray(data.results)) {
        services = data.results;
    } else if (Array.isArray(data.elements)) {
        services = data.elements;
    }

    if (!services.length) {

        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent = "No emergency services found.";

        container.appendChild(message);

        return;
    }

    services.forEach(service => {

        const tags = service.tags || {};

        const name =
            tags.name || service.name || "Emergency Service";

        const type =
            tags.amenity || service.type || "Service";

        const address = [
            tags["addr:street"],
            tags["addr:city"],
            tags["addr:postcode"]
        ].filter(Boolean).join(", ");

        const latitude =
            service.lat ?? service.center?.lat;

        const longitude =
            service.lon ?? service.center?.lon;

        const card = document.createElement("div");
        card.className = "emergency-card";

        const heading = document.createElement("h3");
        heading.textContent = name;

        const category = document.createElement("p");
        category.textContent = type;

        const addressText = document.createElement("p");
        addressText.textContent =
            address || "Address not available";

        card.append(heading, category, addressText);

        if (Number.isFinite(Number(latitude))
            && Number.isFinite(Number(longitude))) {

            const link = document.createElement("a");

            link.href =
                `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`;

            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "View on Map";

            card.appendChild(link);
        }

        container.appendChild(card);
    });
}


/* =========================================
   API SOURCE STATUS
========================================= */

async function loadSourceStatus() {

    const container = $("sourceStatus");

    if (!container) return;

    if (!navigator.onLine) {

        container.textContent =
            "Source status cannot be checked offline.";

        return;
    }

    try {

        const data = await apiRequest("/api/sources");

        const sources = Array.isArray(data)
            ? data
            : data.sources || [];

        container.replaceChildren();

        sources.forEach(source => {

            const card = document.createElement("div");
            card.className = "source-card";

            const heading = document.createElement("h3");
            heading.textContent =
                source.name || source.source || "Data Source";

            const status = document.createElement("p");

            const available =
                source.status === "online"
                || source.available === true;

            status.textContent = available
                ? `● ${t("connected")}`
                : `● ${t("unavailable")}`;

            status.className = available
                ? "source-online"
                : "source-offline";

            card.append(heading, status);
            container.appendChild(card);
        });

        if (!sources.length) {
            container.textContent = t("noData");
        }

    } catch (error) {

        container.textContent =
            "Could not load source status.";
    }
}


/* =========================================
   ERROR DISPLAY
========================================= */

function showError(elementId, message) {

    const element = $(elementId);

    if (!element) return;

    const error = document.createElement("div");

    error.className = "error-message";
    error.textContent = message || t("error");

    element.replaceChildren(error);
}


/* =========================================
   HTML ESCAPING
========================================= */

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, character => {

        const replacements = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return replacements[character];
    });
}


/* =========================================
   SERVICE WORKER
========================================= */

async function registerServiceWorker() {

    if (!("serviceWorker" in navigator)) return;

    try {

        await navigator.serviceWorker.register(
            "/service-worker.js"
        );

        console.log("Service Worker registered.");

    } catch (error) {
        console.warn("Service Worker registration failed:", error);
    }
}


/* =========================================
   MY LOCATION
========================================= */

function useMyLocation() {

    if (!navigator.geolocation) {
        alert("Location services are not supported.");
        return;
    }

    navigator.geolocation.getCurrentPosition(

        async position => {

            const location = {
                name: "My Location",
                latitude: position.coords.latitude,
                longitude: position.coords.longitude
            };

            try {

                await loadWeatherForLocation(location);

                if (worldMap) {
                    await selectMapLocation(location);
                }

            } catch (error) {
                alert(error.message);
            }
        },

        () => {
            alert(
                "Could not access your location. Please allow location permission."
            );
        },

        {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 300000
        }
    );
}


/* =========================================
   EVENT LISTENERS
========================================= */

function setupEventListeners() {

    $("weatherSearchButton")?.addEventListener(
        "click",
        handleWeatherSearch
    );

    $("weatherSearch")?.addEventListener("keydown", event => {
        if (event.key === "Enter") handleWeatherSearch();
    });

    $("mapSearchButton")?.addEventListener(
        "click",
        handleMapSearch
    );

    $("mapSearch")?.addEventListener("keydown", event => {
        if (event.key === "Enter") handleMapSearch();
    });

    $("resetMapButton")?.addEventListener(
        "click",
        resetMap
    );

    $("soundToggleButton")?.addEventListener(
        "click",
        toggleAlertSound
    );

    $("languageSelect")?.addEventListener(
        "change",
        applyLanguage
    );

    $("emergencySearchButton")?.addEventListener(
        "click",
        handleEmergencySearch
    );

    $("emergencySearch")?.addEventListener("keydown", event => {
        if (event.key === "Enter") handleEmergencySearch();
    });

    $("useMyLocationButton")?.addEventListener(
        "click",
        useMyLocation
    );

    document.querySelectorAll(".city-button").forEach(button => {

        button.addEventListener("click", () => {
            handleQuickCity(button.dataset.city);
        });
    });
}


/* =========================================
   APPLICATION STARTUP
========================================= */

async function initializeApplication() {

    console.log("RuralConnect AI starting...");

    if ($("languageSelect")) {
        $("languageSelect").value = selectedLanguage;
    }

    applyLanguage();

    updateConnectionStatus();
    updateClock();

    setInterval(updateClock, 1000);

    setupEventListeners();

    try {
        await openDatabase();
    } catch (error) {
        console.warn("Offline database unavailable:", error);
    }

    await registerServiceWorker();

    initializeMap();

    if (navigator.onLine) {

        loadDisasters();
        loadEarthquakes();
        loadRegionalWeather();
        loadSourceStatus();

    } else {

        loadSavedWeather();
        loadDisasters();
        loadEarthquakes();
        loadRegionalWeather();
    }

    startRefreshTimers();

    console.log("RuralConnect AI ready.");
}


document.addEventListener(
    "DOMContentLoaded",
    initializeApplication
);