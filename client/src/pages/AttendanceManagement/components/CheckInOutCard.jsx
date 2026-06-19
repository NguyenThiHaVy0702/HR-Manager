import React, {useEffect, useState} from "react";
import axios from "axios";
import BASE_URL from "../../../config/api.js";
import {formatTime, todayISO} from "../utils.js";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";

const BASE = `${BASE_URL}/attendance`;

const fmtHM = (h) => {
    if (h === null || h === undefined) return "0h 0m";
    const total = Math.max(0, Math.round(h * 60));
    return `${Math.floor(total / 60)}h ${total % 60}m`;
};

const CheckInOutCard = ({onChanged}) => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const { language } = useAppPreferences();
    const locale = language === "vi-VN" ? "vi" : "en";
    const copy = appText[locale].attendance.checkInOut;

    const load = async () => {
        setError(null);
        try {
            const res = await axios.get(`${BASE}/me/today`, {withCredentials: true});
            setData(res.data?.data || null);
        } catch (err) {
            setError(err.response?.data?.message || err.message);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const handleTap = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await axios.post(`${BASE}/check-in`, {}, {withCredentials: true});
            setData(res.data?.data || null);
            onChanged?.();
        } catch (err) {
            setError(err.response?.data?.message || err.message);
        } finally {
            setLoading(false);
        }
    };

    const hasCheckedIn = Boolean(data?.check_in);
    const hasCheckedOut = Boolean(data?.check_out);
    const buttonLabel = hasCheckedOut
        ? copy.completed
        : !hasCheckedIn
            ? copy.checkIn
            : copy.checkOut;
    const buttonDisabled = loading || hasCheckedOut;
    const progressPct = data?.required_hours
        ? Math.min(100, Math.round((100 * (data.work_hours || 0)) / data.required_hours))
        : 0;

    return (
        <div className="check-card-strip">
            <div className="check-card-info">
                <p className="check-card-eyebrow">
                    {copy.tracking} - {todayISO()}
                </p>
                <h4 className="check-card-title">
                    {!hasCheckedIn
                        ? copy.ready
                        : hasCheckedOut
                            ? copy.checkedInRange(formatTime(data.check_in), formatTime(data.check_out))
                            : copy.checkedIn(formatTime(data.check_in))}
                </h4>
                {data && (
                    <div className="check-card-meta">
                        {fmtHM(data.work_hours)} / {fmtHM(data.required_hours)}
                        {data.employment_type ? ` (${data.employment_type})` : ""}
                    </div>
                )}
                <div className="check-card-progress">
                    <div
                        className={`check-card-progress-fill ${data?.completed ? "is-complete" : ""}`}
                        style={{width: `${progressPct}%`}}
                    />
                </div>
                {error && (
                    <p className="check-card-error">
                        {error}
                    </p>
                )}
            </div>
            <div className="attn-filter-group">
                <button
                    className={`btn-primary check-card-btn ${loading ? "is-loading" : ""}`}
                    disabled={buttonDisabled}
                    onClick={handleTap}
                >
                    {loading ? copy.processing : buttonLabel}
                </button>
            </div>
        </div>
    );
};

export default CheckInOutCard;
