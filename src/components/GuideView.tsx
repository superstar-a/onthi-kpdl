import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  CheckSquare,
  FileText,
  Search,
} from 'lucide-react';
import { CHEAT_SHEETS, ESSAY_TEMPLATES } from '../data/studyGuide';

interface GuideViewProps {
  initialChapterId?: string | null;
}

export const GuideView: React.FC<GuideViewProps> = ({ initialChapterId }) => {
  const [subTab, setSubTab] = useState<'formulas' | 'essays' | 'calculators'>(
    'formulas'
  );
  const [filterChapter, setFilterChapter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (initialChapterId && initialChapterId !== 'ml_basics') {
      setSubTab('formulas');
      setFilterChapter(initialChapterId);
    }
  }, [initialChapterId]);

  // Interactive Calculator 1: Confusion Matrix
  const [tp, setTp] = useState(90);
  const [fn, setFn] = useState(210);
  const [fp, setFp] = useState(140);
  const [tn, setTn] = useState(9560);

  const cmAll = tp + fn + fp + tn;
  const cmAcc = cmAll > 0 ? (tp + tn) / cmAll : 0;
  const cmPrec = tp + fp > 0 ? tp / (tp + fp) : 0;
  const cmRec = tp + fn > 0 ? tp / (tp + fn) : 0;
  const cmF1 = cmPrec + cmRec > 0 ? (2 * cmPrec * cmRec) / (cmPrec + cmRec) : 0;

  // Interactive Calculator 2: CART Gini Binary Split
  const [d1Yes, setD1Yes] = useState(7);
  const [d1No, setD1No] = useState(3);
  const [d2Yes, setD2Yes] = useState(2);
  const [d2No, setD2No] = useState(2);

  const n1 = d1Yes + d1No;
  const n2 = d2Yes + d2No;
  const nTot = n1 + n2;
  const totYes = d1Yes + d2Yes;
  const totNo = d1No + d2No;
  const giniRoot =
    nTot > 0 ? 1 - (totYes / nTot) ** 2 - (totNo / nTot) ** 2 : 0;
  const gini1 = n1 > 0 ? 1 - (d1Yes / n1) ** 2 - (d1No / n1) ** 2 : 0;
  const gini2 = n2 > 0 ? 1 - (d2Yes / n2) ** 2 - (d2No / n2) ** 2 : 0;
  const giniSplit = nTot > 0 ? (n1 / nTot) * gini1 + (n2 / nTot) * gini2 : 0;
  const deltaGini = giniRoot - giniSplit;

  // Interactive Calculator 3: Normalization
  const [normV, setNormV] = useState(73600);
  const [normMin, setNormMin] = useState(12000);
  const [normMax, setNormMax] = useState(98000);
  const [normNewMin, setNormNewMin] = useState(0);
  const [normNewMax, setNormNewMax] = useState(1);
  const [normMean, setNormMean] = useState(54000);
  const [normStd, setNormStd] = useState(16000);

  const minMaxVal =
    normMax !== normMin
      ? ((normV - normMin) / (normMax - normMin)) * (normNewMax - normNewMin) +
        normNewMin
      : 0;
  const zScoreVal = normStd !== 0 ? (normV - normMean) / normStd : 0;
  const maxAbsForDecimal = Math.max(Math.abs(normV), Math.abs(normMin), Math.abs(normMax));
  const decJ =
    maxAbsForDecimal >= 1 ? Math.floor(Math.log10(maxAbsForDecimal)) + 1 : 0;
  const decVal = normV / 10 ** decJ;

  const filteredSheets = CHEAT_SHEETS.filter((s) => {
    if (filterChapter !== 'all' && s.chapterId !== filterChapter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      s.title.toLowerCase().includes(q) ||
      s.items.some(
        (it) =>
          it.name.toLowerCase().includes(q) ||
          it.formula.toLowerCase().includes(q) ||
          it.note.toLowerCase().includes(q)
      )
    );
  });

  return (
    <div>
      <div className="section-header" style={{ marginTop: 0 }}>
        <h2 className="section-title">
          <BookOpen size={21} color="#4f46e5" /> Cẩm nang Ôn thi & Chiến thuật 4 câu Tự luận
        </h2>

        <div className="nav-tabs">
          <button
            type="button"
            className={`nav-tab ${subTab === 'formulas' ? 'active' : ''}`}
            onClick={() => setSubTab('formulas')}
          >
            <FileText size={15} /> Bảng công thức (Ch.1–9)
          </button>
          <button
            type="button"
            className={`nav-tab ${subTab === 'essays' ? 'active' : ''}`}
            onClick={() => setSubTab('essays')}
          >
            <CheckSquare size={15} /> 4 Dạng Tự luận trọng tâm
          </button>
          <button
            type="button"
            className={`nav-tab ${subTab === 'calculators' ? 'active' : ''}`}
            onClick={() => setSubTab('calculators')}
          >
            <Calculator size={15} /> Kiểm tra bấm máy
          </button>
        </div>
      </div>

      {/* TAB 1: FORMULAS CHEAT SHEET */}
      {subTab === 'formulas' && (
        <div>
          <div
            className="card"
            style={{
              padding: 14,
              marginBottom: 16,
              display: 'flex',
              gap: 12,
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                }}
              />
              <input
                type="text"
                className="input"
                style={{ width: '100%', paddingLeft: 34 }}
                placeholder="Tìm nhanh công thức: Laplace, Gini, Rough Set, IQR, Apriori..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn-sm ${
                  filterChapter === 'all' ? 'btn-primary' : 'btn-outline'
                }`}
                onClick={() => setFilterChapter('all')}
              >
                Tất cả
              </button>
              {CHEAT_SHEETS.map((s) => (
                <button
                  key={s.chapterId}
                  type="button"
                  className={`btn btn-sm ${
                    filterChapter === s.chapterId ? 'btn-primary' : 'btn-outline'
                  }`}
                  onClick={() => setFilterChapter(s.chapterId)}
                >
                  {s.chapterId.replace('ch', 'Ch.')}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {filteredSheets.map((sheet) => (
              <div key={sheet.chapterId} className="card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 14,
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <h3 style={{ margin: 0, fontSize: 16.5 }}>{sheet.title}</h3>
                  <span className="badge badge-primary">{sheet.tag}</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {sheet.items.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: 10,
                        padding: 14,
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>
                        {item.name}
                      </div>
                      <div className="formula-block">{item.formula}</div>
                      <div style={{ fontSize: 13, color: '#475569' }}>{item.note}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: 4 ESSAY TEMPLATES */}
      {subTab === 'essays' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div
            className="card"
            style={{
              background: '#eef2ff',
              borderColor: '#c7d2fe',
              padding: 16,
              fontSize: 14,
            }}
          >
            <strong>Cấu trúc đề thi cuối kỳ IT1.231.3 (90 phút — Không dùng tài liệu):</strong>{' '}
            15 câu Trắc nghiệm + 4 câu Tự luận. 4 dạng dưới đây chiếm xác suất 80–100% xuất hiện
            trong 4 câu tự luận — nắm chắc từng bước trình bày để ăn trọn điểm!
          </div>

          {ESSAY_TEMPLATES.map((tpl) => (
            <div key={tpl.id} className="card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                  marginBottom: 12,
                }}
              >
                <div>
                  <span className="badge badge-primary" style={{ marginRight: 8 }}>
                    {tpl.chapter}
                  </span>
                  <strong style={{ fontSize: 16.5 }}>{tpl.title}</strong>
                </div>
                <span className="badge badge-danger">{tpl.probability}</span>
              </div>

              <div className="chapter-grid" style={{ gap: 14 }}>
                <div
                  style={{
                    background: '#f8fafc',
                    padding: 14,
                    borderRadius: 12,
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 8, color: '#0f172a' }}>
                    Khung trình bày chuẩn ăn trọn điểm:
                  </div>
                  <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: '#334155' }}>
                    {tpl.steps.map((st, i) => (
                      <li key={i} style={{ marginBottom: 6 }}>
                        {st}
                      </li>
                    ))}
                  </ol>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div
                    style={{
                      background: '#fffbeb',
                      padding: 14,
                      borderRadius: 12,
                      border: '1px solid #fde68a',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontWeight: 700,
                        fontSize: 13.5,
                        color: '#b45309',
                        marginBottom: 6,
                      }}
                    >
                      <AlertTriangle size={15} /> Lỗi kinh điển hay bị trừ điểm:
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: '#78350f' }}>
                      {tpl.traps.map((t, i) => (
                        <li key={i} style={{ marginBottom: 4 }}>
                          {t}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div
                    style={{
                      background: '#f0fdf9',
                      padding: 14,
                      borderRadius: 12,
                      border: '1px solid #a7f3d0',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: '#065f46', marginBottom: 6 }}>
                      Ví dụ mẫu (từ Slide): {tpl.workedExample.prompt}
                    </div>
                    <div style={{ fontSize: 13, color: '#064e3b', lineHeight: 1.55 }}>
                      {tpl.workedExample.solutionLines.map((line, i) => (
                        <div key={i}>{line}</div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: INTERACTIVE FORMULA CHECKERS */}
      {subTab === 'calculators' && (
        <div className="chapter-grid">
          {/* Calc 1: CART Gini */}
          <div className="card">
            <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>
              1. Kiểm chứng nhanh CART — Gini Index (Ch.6)
            </h3>
            <p style={{ margin: '0 0 12px', fontSize: 13, color: '#64748b' }}>
              Nhập số mẫu Yes / No của 2 nhánh D1 và D2 sau phép chia nhị phân để đối chiếu kết quả
              tính tay:
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              <label style={{ fontSize: 12.5 }}>
                Nhánh D1 — Yes:
                <input
                  type="number"
                  min={0}
                  className="input"
                  style={{ width: '100%', marginTop: 4 }}
                  value={d1Yes}
                  onChange={(e) => setD1Yes(Math.max(0, Number(e.target.value)))}
                />
              </label>
              <label style={{ fontSize: 12.5 }}>
                Nhánh D1 — No:
                <input
                  type="number"
                  min={0}
                  className="input"
                  style={{ width: '100%', marginTop: 4 }}
                  value={d1No}
                  onChange={(e) => setD1No(Math.max(0, Number(e.target.value)))}
                />
              </label>
              <label style={{ fontSize: 12.5 }}>
                Nhánh D2 — Yes:
                <input
                  type="number"
                  min={0}
                  className="input"
                  style={{ width: '100%', marginTop: 4 }}
                  value={d2Yes}
                  onChange={(e) => setD2Yes(Math.max(0, Number(e.target.value)))}
                />
              </label>
              <label style={{ fontSize: 12.5 }}>
                Nhánh D2 — No:
                <input
                  type="number"
                  min={0}
                  className="input"
                  style={{ width: '100%', marginTop: 4 }}
                  value={d2No}
                  onChange={(e) => setD2No(Math.max(0, Number(e.target.value)))}
                />
              </label>
            </div>
            <div className="formula-block">
              <div>|D| = {nTot} ({totYes}Y, {totNo}N) → Gini(D) = {giniRoot.toFixed(4)}</div>
              <div>Gini(D1) = {gini1.toFixed(4)} | Gini(D2) = {gini2.toFixed(4)}</div>
              <div style={{ color: '#34d399', fontWeight: 700, marginTop: 4 }}>
                Gini_A(D) = {giniSplit.toFixed(4)} | ΔGini = {deltaGini.toFixed(4)}
              </div>
            </div>
          </div>

          {/* Calc 2: Confusion Matrix */}
          <div className="card">
            <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>
              2. Kiểm chứng Confusion Matrix: Precision, Recall & F1 (Ch.6)
            </h3>
            <p style={{ margin: '0 0 12px', fontSize: 13, color: '#64748b' }}>
              Nhập 4 ô TP, FN, FP, TN từ đề bài (mặc định đang là Ví dụ Slide 114):
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              <label style={{ fontSize: 12.5 }}>
                TP (Thật +, Đoán +):
                <input
                  type="number"
                  min={0}
                  className="input"
                  style={{ width: '100%', marginTop: 4 }}
                  value={tp}
                  onChange={(e) => setTp(Math.max(0, Number(e.target.value)))}
                />
              </label>
              <label style={{ fontSize: 12.5 }}>
                FN (Thật +, Đoán −):
                <input
                  type="number"
                  min={0}
                  className="input"
                  style={{ width: '100%', marginTop: 4 }}
                  value={fn}
                  onChange={(e) => setFn(Math.max(0, Number(e.target.value)))}
                />
              </label>
              <label style={{ fontSize: 12.5 }}>
                FP (Thật −, Đoán +):
                <input
                  type="number"
                  min={0}
                  className="input"
                  style={{ width: '100%', marginTop: 4 }}
                  value={fp}
                  onChange={(e) => setFp(Math.max(0, Number(e.target.value)))}
                />
              </label>
              <label style={{ fontSize: 12.5 }}>
                TN (Thật −, Đoán −):
                <input
                  type="number"
                  min={0}
                  className="input"
                  style={{ width: '100%', marginTop: 4 }}
                  value={tn}
                  onChange={(e) => setTn(Math.max(0, Number(e.target.value)))}
                />
              </label>
            </div>
            <div className="formula-block">
              <div>Accuracy  = {(cmAcc * 100).toFixed(2)}% ({tp + tn}/{cmAll})</div>
              <div>Precision = {(cmPrec * 100).toFixed(2)}% ({tp}/{tp + fp})</div>
              <div>Recall    = {(cmRec * 100).toFixed(2)}% ({tp}/{tp + fn})</div>
              <div style={{ color: '#34d399', fontWeight: 700, marginTop: 4 }}>
                F1-Measure = {(cmF1 * 100).toFixed(2)}%
              </div>
            </div>
          </div>

          {/* Calc 3: Normalization */}
          <div className="card" style={{ gridColumn: '1 / -1' }}>
            <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>
              3. Kiểm chứng 3 phép Chuẩn hóa: Min-Max, Z-Score & Decimal Scaling (Ch.3)
            </h3>
            <p style={{ margin: '0 0 12px', fontSize: 13, color: '#64748b' }}>
              Mặc định đang nhập sẵn Ví dụ Slide 45–46 (Income = 73,600). Thay đổi số để đối chiếu
              bài tập của bạn:
            </p>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                gap: 10,
                marginBottom: 14,
              }}
            >
              <label style={{ fontSize: 12.5 }}>
                Giá trị v:
                <input
                  type="number"
                  className="input"
                  style={{ width: '100%', marginTop: 4 }}
                  value={normV}
                  onChange={(e) => setNormV(Number(e.target.value))}
                />
              </label>
              <label style={{ fontSize: 12.5 }}>
                min_A:
                <input
                  type="number"
                  className="input"
                  style={{ width: '100%', marginTop: 4 }}
                  value={normMin}
                  onChange={(e) => setNormMin(Number(e.target.value))}
                />
              </label>
              <label style={{ fontSize: 12.5 }}>
                max_A:
                <input
                  type="number"
                  className="input"
                  style={{ width: '100%', marginTop: 4 }}
                  value={normMax}
                  onChange={(e) => setNormMax(Number(e.target.value))}
                />
              </label>
              <label style={{ fontSize: 12.5 }}>
                new_min:
                <input
                  type="number"
                  className="input"
                  style={{ width: '100%', marginTop: 4 }}
                  value={normNewMin}
                  onChange={(e) => setNormNewMin(Number(e.target.value))}
                />
              </label>
              <label style={{ fontSize: 12.5 }}>
                new_max:
                <input
                  type="number"
                  className="input"
                  style={{ width: '100%', marginTop: 4 }}
                  value={normNewMax}
                  onChange={(e) => setNormNewMax(Number(e.target.value))}
                />
              </label>
              <label style={{ fontSize: 12.5 }}>
                Mean (Ā):
                <input
                  type="number"
                  className="input"
                  style={{ width: '100%', marginTop: 4 }}
                  value={normMean}
                  onChange={(e) => setNormMean(Number(e.target.value))}
                />
              </label>
              <label style={{ fontSize: 12.5 }}>
                Std Dev (σ):
                <input
                  type="number"
                  className="input"
                  style={{ width: '100%', marginTop: 4 }}
                  value={normStd}
                  onChange={(e) => setNormStd(Number(e.target.value))}
                />
              </label>
            </div>
            <div className="formula-block">
              <div>
                Min-Max [{normNewMin}, {normNewMax}]  ⇒  v' = {minMaxVal.toFixed(4)}
              </div>
              <div>Z-Score (v − Ā) / σ  ⇒  v' = {zScoreVal.toFixed(4)}</div>
              <div>
                Decimal Scaling (j = {decJ}, chia 10^{decJ})  ⇒  v' = {decVal.toFixed(5)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
