import React from "react";
import {MdSearch} from "react-icons/md";

const SearchBar = ({value, onChange, placeholder = "Search by name or email"}) => {
    return (
        <label className="accounts-search-field">
            <MdSearch size={18}/>
            <input
                type="search"
                name="accounts-search"
                autoComplete="off"
                placeholder={placeholder}
                value={value}
                onChange={(event) => onChange(event.target.value)}
            />
        </label>
    );
};

export default SearchBar;
