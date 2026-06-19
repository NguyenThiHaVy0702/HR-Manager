import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { BASE_URL } from "../config/api.js";
import fetchApi from "../utils/fetchApi.js";
import useNotifications from "../hooks/useNotifications.js";
import PageLayout from "../components/PageLayout/PageLayout.jsx";

export default function NotificationsDebugPage() {
  const reduxUserId = useSelector(
    (s) =>
      s?.user?.user?.id ||
      s?.user?.user?.user_id ||
      s?.user?.id ||
      s?.user?.user_id ||
      null,
  );
  const reduxUserShape = useSelector((s) => s?.user || null);

  const { items, unreadCount, connected, refresh, markAllRead } =
    useNotifications();

  const [whoami, setWhoami] = useState(null);
  const [whoamiErr, setWhoamiErr] = useState(null);
  const [testStatus, setTestStatus] = useState("");
  const [rawLog, setRawLog] = useState([]);
  const [rawEsRef, setRawEsRef] = useState(null);

  const appendLog = (line) =>
    setRawLog((prev) => [
      `${new Date().toLocaleTimeString()} ${line}`,
      ...prev,
    ].slice(0, 50));

  const startRawStream = () => {
    if (rawEsRef) {
      appendLog("(already open — close first)");
      return;
    }
    appendLog(`opening EventSource(${BASE_URL}/notifications/stream)`);
    const es = new EventSource(`${BASE_URL}/notifications/stream`, {
      withCredentials: true,
    });
    es.onopen = () => appendLog("OPEN");
    es.onerror = (e) =>
      appendLog(`ERROR readyState=${es.readyState} (0=conn,1=open,2=closed)`);
    es.onmessage = (evt) => appendLog(`message (unnamed): ${evt.data}`);
    es.addEventListener("notification", (evt) =>
      appendLog(`notification event: ${evt.data}`),
    );
    setRawEsRef(es);
  };

  const stopRawStream = () => {
    if (rawEsRef) {
      rawEsRef.close();
      setRawEsRef(null);
      appendLog("CLOSED by user");
    }
  };

  const loadWhoami = async () => {
    setWhoamiErr(null);
    const { response, error } = await fetchApi(
      `${BASE_URL}/notifications/whoami`,
    );
    if (error) {
      setWhoami(null);
      setWhoamiErr(error);
      return;
    }
    setWhoami(response);
  };

  useEffect(() => {
    loadWhoami();
  }, []);

  const [targetUserId, setTargetUserId] = useState("");

  const sendTest = async (targetOverride) => {
    setTestStatus("sending...");
    const target = targetOverride !== undefined ? targetOverride : null;
    const { response, error } = await fetchApi(
      `${BASE_URL}/notifications/test`,
      "POST",
      target ? { target_user_id: Number(target) } : null,
    );
    if (error) {
      setTestStatus(`ERROR: ${error.message || "unknown"}`);
      return;
    }
    setTestStatus(
      `created id=${response?.data?.notification_id} for user_id=${response?.target_user_id}`,
    );
  };

  const userIdMatch =
    whoami && reduxUserId && whoami.user?.user_id === reduxUserId;

  return (
    <PageLayout>
    <div style={{ padding: 24, fontFamily: "monospace", fontSize: 13 }}>
      <h2 style={{ fontFamily: "sans-serif" }}>Notifications debug</h2>

      <section style={{ marginBottom: 24 }}>
        <h3 style={{ fontFamily: "sans-serif" }}>Identity</h3>
        <table style={{ borderCollapse: "collapse" }}>
          <tbody>
            <tr>
              <td style={td}>redux user_id</td>
              <td style={td}>{String(reduxUserId)}</td>
            </tr>
            <tr>
              <td style={td}>JWT user_id (server)</td>
              <td style={td}>
                {whoami ? String(whoami.user?.user_id) : "(loading)"}
              </td>
            </tr>
            <tr>
              <td style={td}>match?</td>
              <td
                style={{
                  ...td,
                  background: userIdMatch ? "#d4f7dc" : "#ffd6d6",
                }}
              >
                {whoami ? (userIdMatch ? "YES" : "NO — bug here") : ""}
              </td>
            </tr>
            <tr>
              <td style={td}>roles (JWT)</td>
              <td style={td}>
                {whoami ? JSON.stringify(whoami.user?.roles) : ""}
              </td>
            </tr>
            <tr>
              <td style={td}>active SSE connections (server)</td>
              <td style={td}>
                {whoami ? String(whoami.hub_connection_count) : ""}
              </td>
            </tr>
          </tbody>
        </table>
        {whoamiErr && (
          <pre style={errBox}>
            whoami error: {JSON.stringify(whoamiErr, null, 2)}
          </pre>
        )}
        <button onClick={loadWhoami} style={btn}>
          Reload whoami
        </button>
      </section>

      <section style={{ marginBottom: 24 }}>
        <h3 style={{ fontFamily: "sans-serif" }}>Context state</h3>
        <table style={{ borderCollapse: "collapse" }}>
          <tbody>
            <tr>
              <td style={td}>connected (SSE open)</td>
              <td style={td}>{String(connected)}</td>
            </tr>
            <tr>
              <td style={td}>unreadCount</td>
              <td style={td}>{unreadCount}</td>
            </tr>
            <tr>
              <td style={td}>items.length</td>
              <td style={td}>{items.length}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section style={{ marginBottom: 24 }}>
        <h3 style={{ fontFamily: "sans-serif" }}>Actions</h3>
        <button onClick={() => sendTest()} style={btn}>
          Send test to self
        </button>
        <button onClick={refresh} style={btn}>
          Manual refresh (GET /notifications)
        </button>
        <button onClick={markAllRead} style={btn}>
          Mark all read
        </button>
        <div style={{ marginTop: 12, display: "flex", gap: 8, alignItems: "center", fontFamily: "sans-serif" }}>
          <label htmlFor="target_user_id">Target user_id:</label>
          <input
            id="target_user_id"
            type="number"
            min="1"
            value={targetUserId}
            onChange={(e) => setTargetUserId(e.target.value)}
            placeholder="e.g. 2"
            style={{ width: 100, padding: "4px 8px", fontFamily: "monospace" }}
          />
          <button
            onClick={() => sendTest(targetUserId)}
            disabled={!targetUserId}
            style={btn}
          >
            Send test to user
          </button>
        </div>
        {testStatus && <div style={{ marginTop: 8 }}>{testStatus}</div>}
      </section>

      <section style={{ marginBottom: 24 }}>
        <h3 style={{ fontFamily: "sans-serif" }}>Raw SSE stream test</h3>
        <p style={{ fontFamily: "sans-serif", color: "#666", margin: "6px 0" }}>
          Bypasses NotificationsContext. Opens its own EventSource so we can
          see exactly what the server is pushing.
        </p>
        <button onClick={startRawStream} style={btn}>
          Open raw stream
        </button>
        <button onClick={stopRawStream} style={btn}>
          Close raw stream
        </button>
        <button onClick={() => setRawLog([])} style={btn}>
          Clear log
        </button>
        <pre
          style={{
            background: "#0b0d0f",
            color: "#a3e635",
            padding: 12,
            maxHeight: 240,
            overflow: "auto",
            marginTop: 8,
          }}
        >
          {rawLog.length === 0 ? "(no events yet)" : rawLog.join("\n")}
        </pre>
      </section>

      <section>
        <h3 style={{ fontFamily: "sans-serif" }}>Items (raw)</h3>
        <pre style={{ background: "#f5f5f5", padding: 12, overflow: "auto" }}>
          {JSON.stringify(items, null, 2)}
        </pre>
      </section>

      <section style={{ marginTop: 24 }}>
        <h3 style={{ fontFamily: "sans-serif" }}>Redux user slice (raw)</h3>
        <pre style={{ background: "#f5f5f5", padding: 12, overflow: "auto" }}>
          {JSON.stringify(reduxUserShape, null, 2)}
        </pre>
      </section>
    </div>
    </PageLayout>
  );
}

const td = {
  padding: "4px 12px",
  border: "1px solid #ddd",
};

const btn = {
  marginRight: 8,
  marginBottom: 8,
  padding: "6px 12px",
  cursor: "pointer",
  fontFamily: "sans-serif",
};

const errBox = {
  background: "#ffd6d6",
  padding: 8,
  whiteSpace: "pre-wrap",
};
