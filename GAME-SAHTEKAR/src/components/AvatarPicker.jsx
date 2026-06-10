import { AVATARS } from "../data/avatars.js";

// Emoji karakter seçici. value = seçili emoji, onChange(emoji).
export default function AvatarPicker({ value, onChange }) {
  return (
    <div className="stack center">
      <div className="avatar-preview">{value || "🙂"}</div>
      <div className="faint">Karakterini seç</div>
      <div className="avatar-picker">
        {AVATARS.map((a) => (
          <button
            type="button"
            key={a}
            className={`avatar-opt ${a === value ? "active" : ""}`}
            onClick={() => onChange(a)}
          >
            {a}
          </button>
        ))}
      </div>
    </div>
  );
}
