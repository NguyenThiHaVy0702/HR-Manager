import React from "react";
import {FiChevronLeft, FiChevronRight} from "react-icons/fi";

const AccountsPagination = ({page, totalPages, total, currentCount, onPageChange}) => {
    const pages = Array.from({length: totalPages}, (_, index) => index + 1).filter((num) => {
        if (totalPages <= 5) return true;
        return Math.abs(num - page) <= 2;
    });

    return (
        <div className="accounts-pagination">
            <div className="accounts-pagination-info">
                Showing <strong>{currentCount}</strong> of <strong>{total || 0}</strong> results
            </div>
            <div className="accounts-pagination-controls">
                <button
                    type="button"
                    className="accounts-pagination-btn"
                    disabled={page <= 1}
                    onClick={() => onPageChange(page - 1)}
                    aria-label="Previous page"
                >
                    <FiChevronLeft size={16}/>
                </button>

                {pages.map((num) => (
                    <button
                        key={num}
                        type="button"
                        className={`accounts-pagination-btn ${page === num ? "active" : ""}`}
                        onClick={() => onPageChange(num)}
                    >
                        {num}
                    </button>
                ))}

                <button
                    type="button"
                    className="accounts-pagination-btn"
                    disabled={page >= totalPages}
                    onClick={() => onPageChange(page + 1)}
                    aria-label="Next page"
                >
                    <FiChevronRight size={16}/>
                </button>
            </div>
        </div>
    );
};

export default AccountsPagination;
