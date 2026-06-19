import React, {useState} from 'react';
import {AuthContext} from "../contexts/AuthContext.jsx";

function AuthProvider({children}) {
    const [user, setUser] = useState({});
    const [loggedIn, setLoggedIn] = useState(false);

    return (
        <AuthContext.Provider value={}>
            {children}
        </AuthContext.Provider>
    );
}

export default AuthProvider;