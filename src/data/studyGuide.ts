export interface FormulaItem {
  name: string;
  formula: string;
  note: string;
}

export interface EssayTemplate {
  id: string;
  chapter: string;
  title: string;
  probability: string;
  steps: string[];
  traps: string[];
  workedExample: {
    prompt: string;
    solutionLines: string[];
  };
}

export const CHEAT_SHEETS: {
  chapterId: string;
  title: string;
  tag: string;
  items: FormulaItem[];
}[] = [
  {
    chapterId: 'ch1',
    title: 'Chương 1 • Quy trình & Khái niệm sống còn',
    tag: '3–4 câu TN',
    items: [
      {
        name: '7 bước KDD (C-I-S-T → M-E-P)',
        formula: 'Cleaning → Integration → Selection → Transformation → Data Mining → Pattern Evaluation → Knowledge Presentation',
        note: 'Lặp đi lặp lại (Iterative). Data Mining chỉ là bước 5 trong KDD.',
      },
      {
        name: '6 pha CRISP-DM',
        formula: 'Business Understanding → Data Understanding → Data Preparation → Modeling → Evaluation → Deployment',
        note: 'SEMMA (SAS, 5 bước): Sample → Explore → Modify → Model → Assess.',
      },
      {
        name: 'KHÔNG phải Data Mining',
        formula: 'Simple search / SQL query  &  Deductive expert systems',
        note: 'Mẫu thú vị KDD: Non-trivial, Implicit, Previously unknown, Potentially useful.',
      },
      {
        name: 'Model vs Pattern & Descriptive vs Predictive',
        formula: 'Model = Global (toàn cục) | Pattern = Local (cục bộ)',
        note: 'Descriptive: Characterization, Association, Clustering. Predictive: Classification, Regression.',
      },
    ],
  },
  {
    chapterId: 'ch2',
    title: 'Chương 2 • Thang đo & Thống kê Mô tả',
    tag: '2–3 câu TN',
    items: [
      {
        name: 'Phân loại thuộc tính (NOIR)',
        formula: 'Nominal (MSSV, zip) < Ordinal (S,M,L) < Interval (°C, °F, lịch) < Ratio (Kelvin, dài, tiền)',
        note: 'Binary: Symmetric (Nam/Nữ) vs Asymmetric (Xét nghiệm HIV: Dương=1, Âm=0).',
      },
      {
        name: 'Độ lệch (Skewness) & Thực nghiệm',
        formula: 'Lệch phải (+): Mode < Median < Mean | Lệch trái (−): Mean < Median < Mode',
        note: 'mean − mode ≈ 3 × (mean − median). Mean nhạy với Outlier hơn Median.',
      },
      {
        name: 'Tóm tắt 5 số, IQR & Outlier',
        formula: '5 số: {Min, Q1, Median, Q3, Max} | IQR = Q3 − Q1 | Outlier: < Q1−1.5·IQR hoặc > Q3+1.5·IQR',
        note: 'Sample Variance s² chia (n−1); Population Variance σ² chia N.',
      },
      {
        name: 'Quy tắc Phân phối chuẩn',
        formula: '±1σ ≈ 68%  |  ±2σ ≈ 95%  |  ±3σ ≈ 99.7%',
        note: 'Histogram diện tích cột biểu diễn tần suất và cho thấy hình dạng phân bố rõ hơn Boxplot.',
      },
    ],
  },
  {
    chapterId: 'ch3',
    title: 'Chương 3 • Tiền xử lý, Tương quan & Chuẩn hóa',
    tag: '3–4 câu TN',
    items: [
      {
        name: 'Binning (Làm mượt nhiễu)',
        formula: 'Sắp tăng dần → Chia giỏ → Bin Means / Bin Medians / Bin Boundaries',
        note: '4 dạng dữ liệu bẩn: Incomplete, Noisy, Inconsistent, Intentional.',
      },
      {
        name: 'Pearson (Số) & Chi-Square (Rời rạc)',
        formula: 'r ∈ [−1, 1] | χ² = Σ(o_ij − e_ij)² / e_ij | e_ij = count(ai)·count(bj)/N | df = (r−1)(c−1)',
        note: 'χ²_tính > χ²_bảng ⇒ bác bỏ H0 ⇒ A và B PHỤ THUỘC (có tương quan).',
      },
      {
        name: 'Chuẩn hóa Min-Max',
        formula: "v' = [(v − min) / (max − min)] × (new_max − new_min) + new_min",
        note: 'Giữ tỷ lệ tuyến tính, nhưng dễ gặp out-of-bounds và nhạy với Outlier.',
      },
      {
        name: 'Z-Score & Decimal Scaling',
        formula: "Z-Score: v' = (v − Ā) / σ  |  Decimal: v' = v / 10^j (j nhỏ nhất để max(|v'|) < 1)",
        note: 'Z-Score tốt khi không biết min/max hoặc có Outlier.',
      },
    ],
  },
  {
    chapterId: 'ch4',
    title: 'Chương 4 • Luật kết hợp (Apriori)',
    tag: 'TN + 95% Tự luận',
    items: [
      {
        name: 'Support & Confidence',
        formula: 'Sup(A→B) = count(A∪B) / |D|  |  Conf(A→B) = count(A∪B) / count(A)',
        note: 'Luật mạnh: Sup ≥ min_sup VÀ Conf ≥ min_conf. Mẫu số Conf luôn là vế TRÁI!',
      },
      {
        name: 'Số luật ứng viên & Bao hàm',
        formula: 'Số luật từ L = 2^|L| − 2  |  Maximal ⊆ Closed ⊆ All Frequent',
        note: 'Closed = nén lossless; Maximal = nén gọn nhưng mất support của tập con.',
      },
    ],
  },
  {
    chapterId: 'ch6',
    title: 'Chương 6 • CART (Gini), Naive Bayes (Laplace) & F1',
    tag: 'TN + 95–100% Tự luận',
    items: [
      {
        name: 'CART — Gini Index (Luôn chia 2 nhánh!)',
        formula: 'Gini(D) = 1 − Σp_i²  |  Gini_A(D) = (|D1|/|D|)Gini(D1) + (|D2|/|D|)Gini(D2)',
        note: 'Chọn Gini_A(D) NHỎ NHẤT (ΔGini LỚN NHẤT). Rời rạc v giá trị → (2^v − 2)/2 phép chia; liên tục → n−1 trung điểm.',
      },
      {
        name: 'Naive Bayes + Laplace (Đúng quy ước thầy Dương!)',
        formula: 'P(Ci) = (|Ci,D| + 1) / (|D| + m)  |  P(xk | Ci) = (|Ci,D{xk}| + 1) / (|Ci,D| + r)',
        note: 'm = số lớp; r = số giá trị phân biệt của thuộc tính Ak trên toàn bộ tập D. Cộng +1 cho CẢ HAI!',
      },
      {
        name: 'Confusion Matrix, Precision, Recall & F1',
        formula: 'Precision = TP/(TP+FP) | Recall = TP/(TP+FN) | F1 = 2PR/(P+R)',
        note: 'F_β = [(1+β²)PR] / (β²P + R). F1 luôn nằm giữa P và R.',
      },
    ],
  },
  {
    chapterId: 'ch7',
    title: 'Chương 7 • Lý thuyết Tập Thô (Rough Set)',
    tag: 'TN + 80–90% Tự luận',
    items: [
      {
        name: 'Quan hệ không phân biệt IND(B)',
        formula: 'IND(B) = { (x, y) ∈ U×U | ∀a ∈ B, a(x) = a(y) } → tập thương U/IND(B)',
        note: 'Gom các đối tượng giống nhau y hệt trên TẤT CẢ thuộc tính trong B thành từng lớp tương đương [x]_B.',
      },
      {
        name: 'Xấp xỉ dưới, Xấp xỉ trên, Vùng biên & Độ chính xác',
        formula: 'B̲(X) = {[x]_B ⊆ X} | B̅(X) = {[x]_B ∩ X ≠ ∅} | BN_B(X) = B̅(X) − B̲(X) | α_B(X) = |B̲(X)| / |B̅(X)|',
        note: 'BN_B(X) = ∅ (α=1) ⇒ Tập rõ (Crisp); BN_B(X) ≠ ∅ ⇒ Tập thô (Rough). Luôn nhớ B̲(X) ⊆ X ⊆ B̅(X).',
      },
    ],
  },
  {
    chapterId: 'ch9',
    title: 'Chương 9 • Phân cụm K-Means & AGNES',
    tag: 'TN + 85–95% Tự luận',
    items: [
      {
        name: 'K-Means (Phân hoạch — O(t·k·n))',
        formula: 'd(p,q) = √[(p1−q1)² + (p2−q2)²]  |  Tâm mới cj = (1/|Sj|) Σ x  |  SSE = Σ Σ ||x − cj||²',
        note: 'Dừng khi không có điểm nào đổi cụm. Nhạy Outlier, phụ thuộc tâm khởi tạo, phải chọn trước k.',
      },
      {
        name: 'AGNES (Phân cấp Bottom-Up — Dendrogram)',
        formula: 'Single-link = min d(p,q) | Complete-link = max d(p,q) | Average-link = avg d(p,q)',
        note: 'DIANA là Top-Down. Độ phức tạp O(n²)–O(n³), không thể hoàn tác bước đã gộp.',
      },
    ],
  },
];

export const ESSAY_TEMPLATES: EssayTemplate[] = [
  {
    id: 'essay-apriori',
    chapter: 'Chương 4',
    title: 'Dạng 1: Thuật toán Apriori & Sinh Luật kết hợp mạnh',
    probability: '~95% ra 1/4 câu Tự luận',
    steps: [
      'Bước 1: Quy đổi ngưỡng min_sup nếu đề cho % (VD: 40% của 5 giao dịch → min_sup_count = ⌈0.4 × 5⌉ = 2).',
      'Bước 2: Lập bảng C1 → L1, C2 → L2, C3 → L3... Từ C3 trở đi BẮT BUỘC ghi rõ dòng kiểm tra Prune (loại ứng viên có tập con không thuộc L_{k−1}).',
      'Bước 3: Kết luận đầy đủ tập phổ biến L = L1 ∪ L2 ∪ ... kèm số support count.',
      'Bước 4: Sinh đủ 2^|L| − 2 luật từ tập phổ biến yêu cầu, lập bảng: Luật A→B | Support | Confidence = sup(A∪B)/sup(A) | Kết luận Đạt/Loại.',
    ],
    traps: [
      'Nhầm mẫu số Confidence thành sup(B) hoặc |D| (phải chia cho sup của vế TRÁI!).',
      'Quên sinh đủ 2 chiều cho cặp {A,B} hoặc sót 3 luật dạng A → B∧C của bộ 3 {A,B,C}.',
      'Không sắp thứ tự chữ cái (A, B, C...) trong mỗi itemset khi Join.',
    ],
    workedExample: {
      prompt: 'TDB 4 giao dịch: T10={A,C,D}, T20={B,C,E}, T30={A,B,C,E}, T40={B,E}, min_sup = 2.',
      solutionLines: [
        '• L1 = {{A}:2, {B}:3, {C}:3, {E}:3} (Loại {D}:1 < 2).',
        '• C2 → L2 = {{A,C}:2, {B,C}:2, {B,E}:3, {C,E}:2} (Loại {A,B}:1, {A,E}:1).',
        '• Join L2 ⋈ L2: ghép {B,C} & {B,E} → {B,C,E}. Prune: mọi tập con {B,C}, {B,E}, {C,E} ∈ L2 → Giữ!',
        '• Quét DB: sup({B,C,E}) = 2 ≥ 2 → L3 = {{B,C,E}: 2}. Dừng!',
      ],
    },
  },
  {
    id: 'essay-cart-bayes',
    chapter: 'Chương 6',
    title: 'Dạng 2: CART (Gini Index) / Naive Bayes + Laplace / Precision-Recall-F1',
    probability: '~95–100% ra 1–2/4 câu Tự luận',
    steps: [
      'Nếu là CART: (1) Tính Gini(D) gốc; (2) Liệt kê đủ (2^v − 2)/2 phép chia nhị phân cho từng thuộc tính rời rạc (hoặc n−1 trung điểm cho liên tục); (3) Tính Gini_A(D) có trọng số; (4) Chọn phép chia có Gini_A(D) NHỎ NHẤT.',
      'Nếu là Naive Bayes + Laplace: (1) Đếm |D|, số lớp m, số mẫu |Ci,D| và số giá trị phân biệt r của từng thuộc tính trên TOÀN BỘ D; (2) Tính P(Ci) = (|Ci,D|+1)/(|D|+m); (3) Tính P(xk|Ci) = (count+1)/(|Ci,D|+r); (4) Nhân tích theo từng lớp và so sánh.',
      'Nếu là Đánh giá mô hình: Đọc kỹ hàng/cột nào là Actual vs Predicted → Xác định TP, FP, FN, TN → Tính Accuracy, Precision, Recall, F1 (kiểm tra F1 luôn nằm giữa P và R).',
    ],
    traps: [
      'CART: Quên lấy "1 −" trong Gini, hoặc lấy trung bình cộng (Gini(D1)+Gini(D2))/2 quên nhân trọng số |D1|/|D|.',
      'Naive Bayes: Quên cộng +1 ở P(Ci) theo đúng quy ước thầy Dương, hoặc đếm thiếu r khi 1 giá trị không xuất hiện trong lớp No.',
      'Confusion Matrix: Đọc ngược hàng Actual và cột Predicted làm đổi chỗ FP và FN!',
    ],
    workedExample: {
      prompt: 'Play Tennis (9 Yes, 5 No), mẫu X = (Overcast, Cool, High, Strong), r = (3, 3, 2, 2), m = 2.',
      solutionLines: [
        '• Lớp Yes: P(Yes)=(9+1)/(14+2)=10/16; P(Overcast|Y)=(4+1)/(9+3)=5/12; P(Cool|Y)=4/12; P(High|Y)=4/11; P(Strong|Y)=4/11 → Tích = 0.01148.',
        '• Lớp No: P(No)=(5+1)/(14+2)=6/16; P(Overcast|N)=(0+1)/(5+3)=1/8; P(Cool|N)=2/8; P(High|N)=5/7; P(Strong|N)=4/7 → Tích = 0.00478.',
        '• Kết luận: 0.01148 > 0.00478 ⇒ Phân lớp X vào Play = Yes!',
      ],
    },
  },
  {
    id: 'essay-roughset',
    chapter: 'Chương 7',
    title: 'Dạng 3: Lý thuyết Tập Thô — IND(B), Xấp xỉ & Độ chính xác α',
    probability: '~80–90% ra 1/4 câu Tự luận',
    steps: [
      'Bước 1: Liệt kê chính xác tập mục tiêu X từ cột quyết định d của bảng.',
      'Bước 2: Gom các đối tượng có giá trị giống hệt nhau trên mọi thuộc tính thuộc B → viết tập thương U/IND(B) = {E1, E2, ...}.',
      'Bước 3: Xét từng lớp E_i: nếu E_i ⊆ X thì đưa vào B̲(X) và B̅(X); nếu E_i ∩ X ≠ ∅ nhưng E_i ⊄ X thì đưa CẢ LỚP E_i vào B̅(X) và BN_B(X).',
      'Bước 4: Tính α_B(X) = |B̲(X)| / |B̅(X)| và kết luận Crisp (nếu BN=∅) hay Rough (nếu BN≠∅).',
    ],
    traps: [
      'Lỗi chí mạng: Chỉ lấy phần tử thuộc X mà bỏ rơi phần tử còn lại cùng lớp tương đương khi viết B̅(X) và BN_B(X)!',
      'Nhầm mẫu số α_B(X) thành |U| thay vì |B̅(X)|.',
    ],
    workedExample: {
      prompt: 'U/IND(B) = {{x1,x2}, {x3}, {x4,x5}, {x6,x7}} và X = {x1, x2, x4}.',
      solutionLines: [
        '• Xấp xỉ dưới B̲(X) = {x1, x2} (vì {x1,x2} ⊆ X).',
        '• Xấp xỉ trên B̅(X) = {x1, x2, x4, x5} (lấy trọn cả {x4, x5} vì giao X khác rỗng).',
        '• Vùng biên BN_B(X) = {x4, x5}; Vùng ngoài = {x3, x6, x7}.',
        '• Độ chính xác α_B(X) = 2 / 4 = 0.5 ⇒ X là tập thô (Rough set).',
      ],
    },
  },
  {
    id: 'essay-clustering',
    chapter: 'Chương 9',
    title: 'Dạng 4: Phân cụm K-Means hoặc AGNES + Vẽ Dendrogram',
    probability: '~85–95% ra 1/4 câu Tự luận',
    steps: [
      'Nếu là K-Means: Lập bảng tính khoảng cách Euclidean từng điểm đến k tâm → Gán cụm gần nhất → Tính tọa độ tâm mới (trung bình tọa độ từng cụm) → Lặp lại đến vòng không có điểm nào đổi cụm và ghi rõ kết luận hội tụ.',
      'Nếu là AGNES: Lập ma trận khoảng cách gốc → Tìm cặp nhỏ nhất để gộp → Cập nhật lại ma trận khoảng cách theo đúng chuẩn đề yêu cầu (Single-link=MIN, Complete-link=MAX, Average-link=AVG) → Lặp đến khi còn 1 cụm → Vẽ cây Dendrogram có trục cao độ khoảng cách d rõ ràng.',
    ],
    traps: [
      'K-Means: Dừng sớm ngay sau vòng 1 mà quên chạy vòng kiểm tra hội tụ (vòng cuối không có điểm đổi cụm).',
      'AGNES: Dùng nhầm MIN thay cho MAX khi đề hỏi Complete-link, hoặc vẽ Dendrogram không ghi mức khoảng cách d.',
    ],
    workedExample: {
      prompt: 'AGNES Single-link cho 4 điểm 1D: A=1, B=2, C=5, D=9.',
      solutionLines: [
        '• Bước 1: min = d(A,B) = 1 → Gộp {A, B}. Cập nhật: d({A,B},C) = min(4,3)=3; d({A,B},D) = min(8,7)=7.',
        '• Bước 2: min = d({A,B},C) = 3 → Gộp {A, B, C}. Cập nhật: d({A,B,C},D) = min(8,7,4)=4.',
        '• Bước 3: Gộp {A, B, C, D} tại d = 4 → Vẽ Dendrogram với 3 mốc nhánh tại d=1, d=3, d=4.',
      ],
    },
  },
];
