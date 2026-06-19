import React, { useEffect, useRef, useState } from "react";
import { FiChevronDown } from "react-icons/fi";

const CustomDropdown = ({ value, onChange, options, icon: Icon }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = options.find((opt) => opt.value === value) || options[0];

  return (
    <div
      className="custom-filter-dropdown"
      ref={containerRef}
      onClick={() => setIsOpen(!isOpen)}
    >
      <div className="custom-filter-trigger">
        {Icon && <Icon size={16} />}
        <span>{selectedOption?.label || "Select..."}</span>
        <FiChevronDown size={14} className={`dropdown-arrow ${isOpen ? "open" : ""}`} />
      </div>

      {isOpen && (
        <div className="custom-filter-menu">
          {options.map((opt) => (
            <div
              key={opt.value}
              className={`custom-filter-item ${value === opt.value ? "selected" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                onChange(opt.value);
                setIsOpen(false);
              }}
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomDropdown;
