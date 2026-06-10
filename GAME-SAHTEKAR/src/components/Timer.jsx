import { useEffect, useState } from "react";
import { secondsLeft, formatTime } from "../utils/timers.js";

// Firebase'e yazılan bitiş timestamp'ine göre geri sayım yapar.
// onExpire yalnızca bir kez tetiklenir.
export default function Timer({ endsAt, label = "KALAN SÜRE", onExpire }) {
  const [left, setLeft] = useState(() => secondsLeft(endsAt));

  useEffect(() => {
    setLeft(secondsLeft(endsAt));
    let fired = false;
    const tick = () => {
      const s = secondsLeft(endsAt);
      setLeft(s);
      if (s <= 0 && !fired) {
        fired = true;
        onExpire && onExpire();
      }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endsAt]);

  const cls = left <= 5 ? "danger" : left <= 15 ? "warn" : "";
  return (
    <div className={`timer ${cls}`}>
      <span className="time">{formatTime(left)}</span>
      <span className="label">{label}</span>
    </div>
  );
}
