import React, {useCallback} from 'react';

const useCookieStorage = (key) => {
    const getCookie = () => {
        return document.cookie;
    }

    return {
        getCookie
    }
};

export default useCookieStorage;