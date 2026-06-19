import React from "react";
import {
    MdBlock,
    MdCheckCircle,
    MdDeleteOutline,
    MdRestoreFromTrash,
} from "react-icons/md";

const BulkActionBar = ({selectedCount, inTrash, loading, onClear, onBulkAction}) => {
    if (selectedCount === 0) return null;

    return (
        <div className="accounts-bulk-bar">
            <p>{selectedCount} selected</p>
            <div className="accounts-bulk-actions">
                {!inTrash && (
                    <>
                        <button
                            type="button"
                            className="accounts-outline-btn is-success"
                            disabled={loading}
                            onClick={() => onBulkAction("activate")}
                        >
                            <MdCheckCircle size={16}/>
                            Activate
                        </button>
                        <button
                            type="button"
                            className="accounts-outline-btn is-warning"
                            disabled={loading}
                            onClick={() => onBulkAction("deactivate")}
                        >
                            <MdBlock size={16}/>
                            Deactivate
                        </button>
                        <button
                            type="button"
                            className="accounts-outline-btn is-danger"
                            disabled={loading}
                            onClick={() => onBulkAction("delete")}
                        >
                            <MdDeleteOutline size={16}/>
                            Remove
                        </button>
                    </>
                )}
                {inTrash && (
                    <button
                        type="button"
                        className="accounts-primary-btn"
                        disabled={loading}
                        onClick={() => onBulkAction("restore")}
                    >
                        <MdRestoreFromTrash size={16}/>
                        Restore
                    </button>
                )}
                <button
                    type="button"
                    className="accounts-secondary-btn"
                    onClick={onClear}
                    disabled={loading}
                >
                    Clear
                </button>
            </div>
        </div>
    );
};

export default BulkActionBar;
