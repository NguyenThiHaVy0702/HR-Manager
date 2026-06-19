import { useEffect, useRef, useState } from "react";

const LoginCharacter = ({ mood, lookPosition = 0 }) => {
  const [mouseLook, setMouseLook] = useState({ x: 0, y: 0 });
  const botRef = useRef(null);
  const isHiding = mood === "hiding";

  useEffect(() => {
    if (mood !== "idle") return undefined;

    const handleMouseMove = (event) => {
      if (!botRef.current) return;

      const rect = botRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = event.clientX - centerX;
      const dy = event.clientY - centerY;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const maxMove = 8;

      setMouseLook({
        x: (dx / dist) * maxMove,
        y: (dy / dist) * (maxMove / 2),
      });
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [mood]);

  const eyeX =
    mood === "looking"
      ? (lookPosition / 100) * 20 - 10
      : mood === "idle"
        ? mouseLook.x
        : 0;
  const eyeY = mood === "looking" ? 2 : mood === "idle" ? mouseLook.y : 0;
  const isHappy = mood === "looking" && lookPosition > 30;

  return (
    <div className="hr-auth-bot-container" ref={botRef}>
      <div className="hr-auth-bot-wrapper">
        <div className="hr-auth-bot-antenna" />
        <div className="hr-auth-bot-ear left" />
        <div className="hr-auth-bot-ear right" />
        <div className={`hr-auth-bot ${isHiding ? "hiding" : ""}`}>
          <div className="hr-auth-bot-head">
            <div
              className="hr-auth-bot-visor"
              style={{
                transform: isHiding
                  ? "translateY(15px) scale(0.95)"
                  : `translate(${eyeX}px, ${eyeY}px)`,
              }}
            >
              <div className={`hr-auth-bot-eye ${isHappy ? "happy" : ""}`} />
              <div className={`hr-auth-bot-eye ${isHappy ? "happy" : ""}`} />
            </div>
            <div className="hr-auth-bot-mouth" />
          </div>
          <div className="hr-auth-bot-hands">
            <div className="hr-auth-bot-hand" />
            <div className="hr-auth-bot-hand" />
          </div>
        </div>
      </div>
      <div className="hr-auth-bot-shadow" />
    </div>
  );
};

export default LoginCharacter;
