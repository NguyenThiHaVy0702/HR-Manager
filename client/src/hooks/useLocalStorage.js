import {useCallback, useEffect, useState} from "react";

const read = (key, fallback) => {
    if (typeof window === "undefined") return fallback;
    try {
        const raw = window.localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
    } catch {
        return fallback;
    }
};

const useLocalStorage = (key, initialValue) => {
    const [value, setValue] = useState(() => read(key, initialValue));

    useEffect(() => {
        try {
            window.localStorage.setItem(key, JSON.stringify(value));
        } catch {
            /* storage unavailable, silently skip */
        }
    }, [key, value]);

    const remove = useCallback(() => {
        try {
            window.localStorage.removeItem(key);
        } catch {
            /* noop */
        }
    }, [key]);

    return [value, setValue, remove];
};

export default useLocalStorage;
