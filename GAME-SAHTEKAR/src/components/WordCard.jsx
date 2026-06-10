// Gizli kelime kartı. Sahtekara gösterilmez (parent kontrol eder).
export default function WordCard({ word, category, hidden = false }) {
  return (
    <div className="word-card">
      {hidden ? (
        <>
          <div className="word">• • • • •</div>
          <div className="cat">Kelime gizli — sen sahtekarsın</div>
        </>
      ) : (
        <>
          <div className="word">{word}</div>
          {category && <div className="cat">Kategori: {category}</div>}
        </>
      )}
    </div>
  );
}
