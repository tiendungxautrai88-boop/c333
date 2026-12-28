/* ============================================================================
 * EduSuite Quick Exam Review — Cấp 1 (1–5) • Cấp 2 (6–9) • CĐ/ĐH
 * Các kỳ thi: GKI • HKI • GKII • HKII  |  Chế độ: 5 Phút • Đầy Đủ • Dò Bài
 * ========================================================================== */
(function () {
  "use strict";
  if (window.EduSuiteQuickReview) return;

  const DB = {
    cap1: {
      name: "🎒 Cấp 1 (Lớp 1–5)",
      subjects: {
        toan1: {
          name: "📐 Toán Tiểu Học",
          terms: {
            gki: {
              core: [
                "Cấu tạo số tự nhiên, hàng và lớp; làm tròn số đến hàng chục, trăm, nghìn.",
                "Đổi đơn vị đo độ dài & khối lượng: 1 km = 1000 m; 1 tấn = 10 tạ = 1000 kg.",
                "Chu vi HCN: P = (a + b) × 2  |  Diện tích HCN: S = a × b (cùng đơn vị đo)."
              ],
              traps: [
                "Quên đổi về CÙNG ĐƠN VỊ ĐO trước khi tính chu vi, diện tích (VD: 2 m và 5 dm).",
                "Nhầm dấu ngoặc trong biểu thức: phải tính Trong ngoặc → Nhân/Chia → Cộng/Trừ."
              ],
              quiz: [
                { q: "3 tấn 50 kg đổi ra ki-lô-gam bằng bao nhiêu?", o: ["3050 kg", "350 kg", "3500 kg", "3005 kg"], a: 0, w: "3 tấn = 3000 kg ⇒ 3000 + 50 = 3050 kg." },
                { q: "Hình chữ nhật dài 12 cm, rộng 5 cm có chu vi là:", o: ["34 cm", "60 cm", "17 cm", "24 cm"], a: 0, w: "P = (12 + 5) × 2 = 34 cm." },
                { q: "Giá trị của biểu thức 40 - 10 × 2 là:", o: ["20", "60", "30", "10"], a: 0, w: "Nhân chia trước, cộng trừ sau: 40 - 20 = 20." }
              ]
            },
            hki: {
              core: [
                "Bài toán Tổng – Hiệu: Số lớn = (Tổng + Hiệu) : 2  |  Số bé = (Tổng - Hiệu) : 2.",
                "Trung bình cộng = (Tổng các số hạng) : (Số các số hạng).",
                "Phép nhân, chia với 10, 100, 1000 và phép chia cho số có 2 chữ số."
              ],
              traps: [
                "Quên chia 2 trong công thức Tổng – Hiệu.",
                "Hạ chữ số trong phép chia nhưng nhỏ hơn số chia mà quên viết chữ số 0 ở thương."
              ],
              quiz: [
                { q: "Tổng hai số là 50, hiệu hai số là 10. Số lớn là:", o: ["30", "20", "40", "25"], a: 0, w: "Số lớn = (50 + 10) : 2 = 30." },
                { q: "Trung bình cộng của 12, 15 và 18 là:", o: ["15", "45", "14", "16"], a: 0, w: "(12 + 15 + 18) : 3 = 15." },
                { q: "Kết quả của 2040 : 20 là:", o: ["102", "12", "120", "202"], a: 0, w: "2040 : 20 = 102 (chú ý chữ số 0 ở giữa thương)." }
              ]
            },
            gkii: {
              core: [
                "Phân số: Rút gọn phân số về tối giản và Quy đồng mẫu số trước khi cộng/trừ.",
                "Nhân phân số: Tử × Tử, Mẫu × Mẫu  |  Chia phân số: Nhân với phân số đảo ngược.",
                "Bài toán Tổng – Tỉ & Hiệu – Tỉ: Vẽ sơ đồ đoạn thẳng → Tìm tổng (hiệu) số phần bằng nhau."
              ],
              traps: [
                "Cộng tử với tử, mẫu với mẫu (SAI — phải quy đồng mẫu rồi giữ nguyên mẫu).",
                "Chia phân số nhưng quên đảo ngược phân số thứ hai."
              ],
              quiz: [
                { q: "Kết quả phép tính 1/2 + 1/4 là:", o: ["3/4", "2/6", "2/4", "1/6"], a: 0, w: "Quy đồng: 2/4 + 1/4 = 3/4." },
                { q: "Phép chia (2/3) : (4/3) bằng:", o: ["1/2", "8/9", "2/4", "3/2"], a: 0, w: "(2/3) × (3/4) = 6/12 = 1/2." },
                { q: "Rút gọn phân số 18/24 đến tối giản được:", o: ["3/4", "9/12", "6/8", "2/3"], a: 0, w: "Chia cả tử và mẫu cho 6 được 3/4." }
              ]
            },
            hkii: {
              core: [
                "Số thập phân & Tỉ số phần trăm: a% của B = B × a : 100.",
                "Chuyển động đều: Quãng đường s = v × t  |  Vận tốc v = s : t  |  Thời gian t = s : v.",
                "Diện tích hình thang: S = (a + b) × h : 2  |  Hình tròn: C = d × 3,14; S = r × r × 3,14."
              ],
              traps: [
                "Quên đổi thời gian ra giờ thập phân (VD: 1 giờ 30 phút = 1,5 giờ chứ KHÔNG phải 1,3 giờ!).",
                "Tính diện tích hình tam giác hoặc hình thang nhưng quên chia 2."
              ],
              quiz: [
                { q: "1 giờ 30 phút đổi ra giờ là:", o: ["1,5 giờ", "1,3 giờ", "1,03 giờ", "130 giờ"], a: 0, w: "30 phút = 30/60 giờ = 0,5 giờ ⇒ 1,5 giờ." },
                { q: "Ô tô đi với vận tốc 50 km/h trong 2 giờ đi được quãng đường là:", o: ["100 km", "25 km", "52 km", "75 km"], a: 0, w: "s = v × t = 50 × 2 = 100 km." },
                { q: "25% của 200 là:", o: ["50", "25", "40", "75"], a: 0, w: "200 × 25 : 100 = 50." }
              ]
            }
          }
        },
        tv1: {
          name: "📖 Tiếng Việt Tiểu Học",
          terms: {
            gki: {
              core: [
                "Phân biệt Từ đơn & Từ phức (Từ ghép phân loại/tổng hợp vs Từ láy âm/vần).",
                "Chính tả dễ nhầm: quy tắc c/k/q (k, gh, ngh đi với i, e, ê).",
                "Danh từ, Động từ, Tính từ và cách đặt câu đủ Chủ ngữ – Vị ngữ."
              ],
              traps: [
                "Nhầm từ ghép Hán Việt có âm đầu giống nhau là từ láy (VD: 'tươi tốt', 'học hành' là TỪ GHÉP vì cả 2 tiếng đều có nghĩa).",
                "Viết thiếu dấu chấm cuối câu hoặc không viết hoa chữ cái đầu tên riêng."
              ],
              quiz: [
                { q: "Từ nào dưới đây là TỪ LÁY?", o: ["Long lanh", "Học tập", "Tươi tốt", "Bạn bè"], a: 0, w: "'Long lanh' là từ láy âm đầu; các từ còn lại cả 2 tiếng đều có nghĩa riêng nên là từ ghép." },
                { q: "Chữ nào điền đúng với vần '-iêng': '...iêng năng'?", o: ["s (siêng)", "x (xiêng)", "k", "gh"], a: 0, w: "Viết đúng chính tả là 'siêng năng'." },
                { q: "Trong câu 'Chú mèo con đang sưởi nắng', bộ phận Chủ ngữ là:", o: ["Chú mèo con", "đang sưởi nắng", "sưởi nắng", "Chú mèo"], a: 0, w: "Ai/con gì đang sưởi nắng? → 'Chú mèo con'." }
              ]
            },
            hki: {
              core: [
                "Câu kể Ai làm gì? / Ai thế nào? / Ai là gì?.",
                "Biện pháp So sánh & Nhân hóa giúp câu văn tả cảnh, tả vật sinh động.",
                "Dàn ý bài văn Kể chuyện / Tả đồ vật: Mở bài → Thân bài (bao quát → chi tiết) → Kết bài."
              ],
              traps: ["Nhầm vị ngữ của câu 'Ai là gì?' với 'Ai làm gì?' (chú ý từ 'là')."],
              quiz: [
                { q: "Câu 'Bác Hồ là vị lãnh tụ kính yêu' thuộc kiểu câu kể nào?", o: ["Ai là gì?", "Ai làm gì?", "Ai thế nào?", "Câu khiến"], a: 0, w: "Vị ngữ bắt đầu bằng từ 'là' giới thiệu/nhận định." },
                { q: "Câu 'Ông mặt trời thức dậy vén màn mây' dùng biện pháp nghệ thuật gì?", o: ["Nhân hóa", "So sánh", "Điệp từ", "Đảo ngữ"], a: 0, w: "Gọi 'ông', dùng hành động con người 'thức dậy, vén màn' cho mặt trời." }
              ]
            },
            gkii: {
              core: [
                "Câu ghép và cách nối các vế câu ghép bằng quan hệ từ (Vì... nên...; Tuy... nhưng...; Nếu... thì...).",
                "Liên kết câu bằng phép lặp từ ngữ và phép thay thế đại từ."
              ],
              traps: ["Dùng sai cặp quan hệ từ (VD: 'Vì trời mưa nhưng em vẫn đi học' — phải dùng 'Tuy... nhưng...')."],
              quiz: [
                { q: "Cặp quan hệ từ chỉ nguyên nhân – kết quả là:", o: ["Vì ... nên ...", "Tuy ... nhưng ...", "Nếu ... thì ...", "Không những ... mà còn ..."], a: 0, w: "'Vì... nên...' biểu thị nguyên nhân – kết quả." },
                { q: "Điền từ đúng: '___ trời mưa to nhưng Nam vẫn đi học đúng giờ.'", o: ["Tuy", "Vì", "Nếu", "Hễ"], a: 0, w: "Cặp tương phản: Tuy ... nhưng ..." }
              ]
            },
            hkii: {
              core: [
                "Dấu câu tổng hợp: dấu phẩy ngăn cách trạng ngữ/vế câu, dấu hai chấm, ngoặc kép dẫn lời nói trực tiếp.",
                "Tả cây cối / Tả người / Tả phong cảnh: kết hợp 5 giác quan + cảm xúc chân thật."
              ],
              traps: ["Quên đặt dấu phẩy sau bộ phận Trạng ngữ đứng đầu câu."],
              quiz: [
                { q: "Sau bộ phận Trạng ngữ đứng đầu câu, ta thường đặt dấu câu nào?", o: ["Dấu phẩy (,)", "Dấu chấm (.)", "Dấu chấm hỏi (?)", "Dấu ngoặc kép"], a: 0, w: "VD: 'Mùa xuân đến, cây cối đâm chồi nảy lộc.'" }
              ]
            }
          }
        },
        anh1: {
          name: "🇬🇧 Tiếng Anh Tiểu Học",
          terms: {
            gki: {
              core: ["Chào hỏi, hỏi tuổi (How old are you?), số đếm 1–100, màu sắc & đồ dùng học tập.", "To be: I am / He, She, It is / You, We, They are."],
              traps: ["Quên thêm 's' cho danh từ số nhiều sau 'How many...' (How many books...?)."],
              quiz: [
                { q: "She ___ my best friend.", o: ["is", "am", "are", "be"], a: 0, w: "Chủ ngữ ngôi thứ 3 số ít 'She' đi với 'is'." },
                { q: "How many ___ are there on the desk?", o: ["pens", "pen", "a pen", "is pen"], a: 0, w: "Sau 'How many' dùng danh từ đếm được số nhiều (pens)." }
              ]
            },
            hki: {
              core: ["Hỏi khả năng: Can you swim? → Yes, I can / No, I can't.", "Môn học & Thời khóa biểu: What subjects do you have today? (on Monday, in May, at 7 o'clock)."],
              traps: ["Nhầm giới từ thời gian: ON + thứ/ngày, IN + tháng/năm, AT + giờ."],
              quiz: [
                { q: "I have English ___ Monday and Wednesday.", o: ["on", "in", "at", "to"], a: 0, w: "Dùng 'on' trước các thứ trong tuần." },
                { q: "Can your brother ride a bike? — Yes, he ___.", o: ["can", "is", "does", "do"], a: 0, w: "Câu hỏi với 'Can' trả lời bằng 'can'." }
              ]
            },
            gkii: {
              core: ["Hiện tại tiếp diễn: S + am/is/are + V-ing (now, at the moment).", "Nghề nghiệp & Gia đình: What does your father do? → He is a doctor."],
              traps: ["Thêm -ing nhưng quên động từ to be (I playing → SAI, phải là I am playing)."],
              quiz: [
                { q: "Look! The children ___ football in the yard.", o: ["are playing", "play", "plays", "is playing"], a: 0, w: "'The children' là số nhiều + 'Look!' → are playing." }
              ]
            },
            hkii: {
              core: ["Thì Quá khứ đơn cơ bản: Where were you yesterday? / What did you do last weekend?", "Dự định mùa hè: I'm going to visit Ha Long Bay."],
              traps: ["Sau trợ động từ 'did' động từ phải trở về NGUYÊN MẪU (Did you go...? chứ không phải Did you went)."],
              quiz: [
                { q: "What did you ___ yesterday evening?", o: ["watch", "watched", "watching", "watches"], a: 0, w: "Đã có trợ động từ 'did' nên động từ chính giữ nguyên mẫu 'watch'." }
              ]
            }
          }
        }
      }
    },

    cap2: {
      name: "📘 Cấp 2 (Lớp 6–9)",
      subjects: {
        toan2: {
          name: "📐 Toán THCS",
          terms: {
            gki: {
              core: [
                "Lũy thừa & Số hữu tỉ / Căn bậc hai: √(A²) = |A| (điều kiện xác định √A là A ≥ 0).",
                "7 Hằng đẳng thức đáng nhớ: (a±b)² = a² ± 2ab + b²; a² - b² = (a-b)(a+b).",
                "Hệ thức lượng tam giác vuông: h² = b'·c'; b² = a·b'; sin = đối/huyền, cos = kề/huyền, tan = đối/kề."
              ],
              traps: [
                "Quên dấu giá trị tuyệt đối khi đưa ra khỏi căn: viết √(x²) = x là SAI khi x < 0 (phải là |x|).",
                "Quên tìm Điều kiện xác định (ĐKXĐ) trước khi rút gọn phân thức hoặc biểu thức chứa căn."
              ],
              quiz: [
                { q: "Điều kiện xác định của biểu thức √(2x - 6) là:", o: ["x ≥ 3", "x > 3", "x ≤ 3", "x ≠ 3"], a: 0, w: "2x - 6 ≥ 0 ⇔ 2x ≥ 6 ⇔ x ≥ 3." },
                { q: "Khai triển hằng đẳng thức x² - 9 ta được:", o: ["(x - 3)(x + 3)", "(x - 9)(x + 9)", "(x - 3)²", "x(x - 9)"], a: 0, w: "a² - b² = (a - b)(a + b) với b = 3." },
                { q: "Với a < 0 thì √(a²) bằng:", o: ["-a", "a", "a²", "Không tồn tại"], a: 0, w: "√(a²) = |a| = -a (vì a < 0 nên -a > 0)." }
              ]
            },
            hki: {
              core: [
                "Hàm số bậc nhất y = ax + b (a ≠ 0): đồng biến khi a > 0, nghịch biến khi a < 0; song song khi a = a' và b ≠ b'.",
                "Hệ hai phương trình bậc nhất 2 ẩn (phương pháp thế & cộng đại số).",
                "Đường tròn (O; R): Tiếp tuyến vuông góc với bán kính tại tiếp điểm; tính chất 2 tiếp tuyến cắt nhau."
              ],
              traps: ["Xét hai đường thẳng song song chỉ cho a = a' mà QUÊN điều kiện b ≠ b' (trùng nhau)."],
              quiz: [
                { q: "Đường thẳng y = (m - 2)x + 3 song song với đường thẳng y = 4x - 1 khi:", o: ["m = 6", "m = 2", "m = 4", "m = -2"], a: 0, w: "m - 2 = 4 (và 3 ≠ -1 luôn đúng) ⇔ m = 6." },
                { q: "Nghiệm của hệ phương trình { x + y = 5 ; x - y = 1 } là:", o: ["(3; 2)", "(2; 3)", "(4; 1)", "(1; 4)"], a: 0, w: "Cộng 2 vế: 2x = 6 ⇒ x = 3 ⇒ y = 2." }
              ]
            },
            gkii: {
              core: [
                "Hàm số y = ax² (a ≠ 0) & Phương trình bậc hai ax² + bx + c = 0: Δ = b² - 4ac.",
                "Hệ thức Vi-ét (khi Δ ≥ 0): x₁ + x₂ = -b/a  và  x₁·x₂ = c/a.",
                "Góc nội tiếp = 1/2 số đo cung bị chắn; Tứ giác nội tiếp có tổng 2 góc đối bằng 180°."
              ],
              traps: ["Áp dụng ngay hệ thức Vi-ét tìm tham số m mà QUÊN đặt điều kiện phương trình có nghiệm (Δ ≥ 0)!"],
              quiz: [
                { q: "Theo hệ thức Vi-ét, tổng hai nghiệm x₁ + x₂ của PT x² - 7x + 10 = 0 là:", o: ["7", "-7", "10", "-10"], a: 0, w: "Δ = 49 - 40 = 9 > 0; x₁ + x₂ = -b/a = 7." },
                { q: "Tứ giác ABCD nội tiếp đường tròn có góc A = 70° thì góc đối diện C bằng:", o: ["110°", "70°", "20°", "140°"], a: 0, w: "Tổng hai góc đối tứ giác nội tiếp bằng 180° ⇒ C = 180° - 70° = 110°." }
              ]
            },
            hkii: {
              core: [
                "Giải bài toán bằng cách lập phương trình / hệ phương trình (Chuyển động, Năng suất, Phần trăm).",
                "Hình không gian THCS: Hình trụ (V = πR²h), Hình nón (V = 1/3·πR²h), Hình cầu (V = 4/3·πR³).",
                "Xác suất – Thống kê cơ bản: P(A) = n(A) / n(Ω)."
              ],
              traps: ["Bài lập phương trình: quên ghi ĐƠN VỊ và ĐIỀU KIỆN của ẩn x (VD: x ∈ N*, x > 0), mất ngay 0.25đ trình bày!"],
              quiz: [
                { q: "Thể tích hình trụ có bán kính đáy R = 3 cm, chiều cao h = 5 cm là:", o: ["45π cm³", "15π cm³", "30π cm³", "90π cm³"], a: 0, w: "V = π·R²·h = π·3²·5 = 45π cm³." },
                { q: "Gieo một con xúc xắc cân đối, xác suất xuất hiện mặt có số chấm chẵn là:", o: ["1/2", "1/3", "1/6", "2/3"], a: 0, w: "Các mặt chẵn {2, 4, 6} có 3 kết quả / 6 khả năng = 1/2." }
              ]
            }
          }
        },
        khtn2: {
          name: "🔬 KHTN (Lý – Hóa – Sinh)",
          terms: {
            gki: {
              core: [
                "Vật lí: Khối lượng riêng D = m/V; Áp suất p = F/S; Định luật Ôm I = U/R.",
                "Hóa học: Số mol n = m/M = V(đkc)/24,79; nồng độ C% = (m_ct / m_dd)·100%; C_M = n/V.",
                "Sinh học: Cấu tạo tế bào, quang hợp & hô hấp tế bào."
              ],
              traps: ["Chú ý điều kiện chuẩn mới (25°C, 1 bar): 1 mol khí chiếm 24,79 lít (không dùng 22,4 lít cũ)!"],
              quiz: [
                { q: "Ở điều kiện chuẩn (25°C, 1 bar), 0,5 mol khí H₂ có thể tích là:", o: ["12,395 lít", "11,2 lít", "24,79 lít", "22,4 lít"], a: 0, w: "V = n × 24,79 = 0,5 × 24,79 = 12,395 lít." },
                { q: "Đặt hiệu điện thế 12 V vào hai đầu điện trở 6 Ω thì cường độ dòng điện là:", o: ["2 A", "72 A", "0,5 A", "18 A"], a: 0, w: "I = U / R = 12 / 6 = 2 A." }
              ]
            },
            hki: {
              core: [
                "Điện học: Mạch nối tiếp R_tđ = R₁ + R₂; Mạch song song 1/R_tđ = 1/R₁ + 1/R₂; Công suất P = U·I = I²R.",
                "Hóa vô cơ: Chuỗi phản ứng Kim loại – Oxit – Axit – Bazơ – Muối & Dãy hoạt động hóa học."
              ],
              traps: ["Cho Cu tác dụng với dung dịch HCl loãng (SAI — Cu đứng sau H nên KHÔNG phản ứng với HCl)."],
              quiz: [
                { q: "Hai điện trở R₁ = 6 Ω và R₂ = 3 Ω mắc SONG SONG có điện trở tương đương là:", o: ["2 Ω", "9 Ω", "3 Ω", "18 Ω"], a: 0, w: "R_tđ = (6 × 3) / (6 + 3) = 18 / 9 = 2 Ω." }
              ]
            },
            gkii: {
              core: [
                "Quang học: Khúc xạ ánh sáng, Thấu kính hội tụ & phân kì (1/f = 1/d + 1/d').",
                "Hóa hữu cơ: Hiđrocacbon (Metan, Etilen làm mất màu dung dịch Brom) & Rượu etylic, Axit axetic."
              ],
              traps: ["Nhầm chất làm mất màu nước Brom: Etilen (có liên kết đôi C=C) làm mất màu, còn Metan thì không."],
              quiz: [
                { q: "Khí nào sau đây làm mất màu dung dịch Brom ở điều kiện thường?", o: ["Etilen (C₂H₄)", "Metan (CH₄)", "Khí Nitơ (N₂)", "Khí Cacbonic (CO₂)"], a: 0, w: "Etilen có liên kết đôi kém bền nên tham gia phản ứng cộng với Br₂." }
              ]
            },
            hkii: {
              core: [
                "Sinh học di truyền: ADN (nguyên tắc bổ sung A-T, G-X), NST và các quy luật Menđen.",
                "Tổng ôn năng lượng, bảo toàn khối lượng (m_trước = m_sau) và chuỗi thức ăn sinh thái."
              ],
              traps: ["Trong ADN: A liên kết với T, G liên kết với X (tổng số nu N = 2A + 2G)."],
              quiz: [
                { q: "Một đoạn ADN có A = 300 nu và G = 200 nu. Tổng số nuclêôtit của đoạn ADN là:", o: ["1000", "500", "600", "800"], a: 0, w: "N = 2A + 2G = 2×300 + 2×200 = 1000 nu." }
              ]
            }
          }
        },
        vananh2: {
          name: "✍️ Văn & Anh THCS",
          terms: {
            gki: {
              core: [
                "Ngữ Văn: Đọc hiểu thể loại thơ/truyện ngoài SGK; xác định ngôi kể, biện pháp tu từ và nêu tác dụng (gợi hình + gợi cảm).",
                "Tiếng Anh: Thì Hiện tại đơn vs Hiện tại tiếp diễn; Quá khứ đơn vs Hiện tại hoàn thành."
              ],
              traps: ["Nêu biện pháp tu từ trong Đọc hiểu nhưng chỉ gọi tên mà QUÊN nêu tác dụng → mất nửa số điểm!"],
              quiz: [
                { q: "We ___ each other since we were in grade 6.", o: ["have known", "knew", "know", "are knowing"], a: 0, w: "Mệnh đề 'since + quá khứ đơn' → mệnh đề chính dùng Hiện tại hoàn thành." }
              ]
            },
            hki: {
              core: [
                "Ngữ Văn: Viết đoạn văn nghị luận ~200 chữ (Đoạn diễn dịch / quy nạp / tổng-phân-hợp).",
                "Tiếng Anh: Câu bị động (be + V3/ed), Câu tường thuật (lùi 1 thì, đổi ngôi & trạng từ)."
              ],
              traps: ["Câu tường thuật Yes/No quên dùng if/whether hoặc vẫn đảo trợ động từ lên trước chủ ngữ."],
              quiz: [
                { q: "This bridge ___ in 2020.", o: ["was built", "built", "is built", "has built"], a: 0, w: "Bị động quá khứ đơn ('in 2020'): was/were + V3/ed." }
              ]
            },
            gkii: {
              core: [
                "Tiếng Anh: Câu điều kiện loại 1 & loại 2 (If I were you...); Mệnh đề quan hệ (who, whom, which, that, whose).",
                "Ngữ Văn: Nghị luận xã hội về một hiện tượng đời sống / tư tưởng đạo lý."
              ],
              traps: ["Dùng dấu phẩy sau danh từ riêng rồi viết 'that' (SAI — mệnh đề quan hệ có dấu phẩy KHÔNG được dùng 'that')."],
              quiz: [
                { q: "Ha Noi, ___ is the capital of Viet Nam, is famous for its autumn.", o: ["which", "that", "who", "where"], a: 0, w: "Mệnh đề quan hệ không xác định (có dấu phẩy) chỉ vật dùng 'which', tuyệt đối không dùng 'that'." }
              ]
            },
            hkii: {
              core: [
                "Tổng ôn viết lại câu giữ nguyên nghĩa (Although ↔ Despite/In spite of; Because ↔ Because of; So...that / Such...that).",
                "Phân tích tác phẩm văn học trọng tâm & liên hệ bản thân sâu sắc."
              ],
              traps: ["Sau Despite / In spite of là Cụm danh từ hoặc V-ing (KHÔNG đi với mệnh đề S + V)."],
              quiz: [
                { q: "___ the heavy traffic, she arrived at the exam room on time.", o: ["Despite", "Although", "Because", "Even though"], a: 0, w: "'the heavy traffic' là cụm danh từ → dùng Despite." }
              ]
            }
          }
        }
      }
    },

    cddh: {
      name: "🎓 Cao Đẳng & Đại Học",
      subjects: {
        toandh: {
          name: "∫ Giải Tích & Đại Số Tuyến Tính",
          terms: {
            gki: {
              core: [
                "Giới hạn & Vô cùng bé tương đương (khi x → 0): sin x ~ x, ln(1+x) ~ x, e^x - 1 ~ x, 1 - cos x ~ x²/2.",
                "Quy tắc L'Hôpital cho dạng 0/0, ∞/∞ và Khai triển Maclaurin cấp n.",
                "Khử Gauss – Jordan tìm hạng ma trận rank(A) và giải hệ phương trình tuyến tính AX = B."
              ],
              traps: [
                "Thay vô cùng bé tương đương trực tiếp trong HIỆU hai số hạng gần bằng nhau (VD: sin x - tan x ~ x - x = 0 là SAI — phải khai triển Taylor đến bậc 3!)."
              ],
              quiz: [
                { q: "Giới hạn lim(x→0) của [ (1 - cos 2x) / x² ] bằng:", o: ["2", "1", "1/2", "4"], a: 0, w: "Khi u→0: 1 - cos u ~ u²/2 ⇒ 1 - cos(2x) ~ (2x)²/2 = 2x² ⇒ 2x²/x² = 2." },
                { q: "Hệ phương trình tuyến tính AX = B có nghiệm khi và chỉ khi (Định lý Kronecker-Capelli):", o: ["rank(A) = rank(A|B)", "det(A) = 0", "rank(A) < rank(A|B)", "Số ẩn bằng số PT"], a: 0, w: "Hệ tương thích ⇔ hạng ma trận hệ số bằng hạng ma trận mở rộng." }
              ]
            },
            hki: {
              core: [
                "Tích phân suy rộng loại 1 & 2: Hội tụ của ∫(1→+∞) dx/x^p khi p > 1; ∫(0→1) dx/x^p khi p < 1.",
                "Trị riêng & Vector riêng: Giải PT đặc trưng det(A - λI) = 0 và chéo hóa ma trận P⁻¹AP = D."
              ],
              traps: ["Nhầm điều kiện hội tụ p > 1 ở cận ∞ với cận điểm kỳ dị 0 (ở cận 0 hội tụ khi p < 1)."],
              quiz: [
                { q: "Tích phân suy rộng ∫(1 → +∞) [ 1 / x^p ] dx hội tụ khi và chỉ khi:", o: ["p > 1", "p < 1", "p ≥ 1", "p > 0"], a: 0, w: "Tích phân Riemann loại 1 ở cận +∞ hội tụ khi p > 1." },
                { q: "Tổng các trị riêng (tính cả bội đại số) của ma trận vuông A luôn bằng:", o: ["Vết của A — trace(A)", "Định thức det(A)", "Hạng rank(A)", "0"], a: 0, w: "Tổng các trị riêng = trace(A) (tổng đường chéo chính); tích các trị riêng = det(A)." }
              ]
            },
            gkii: {
              core: [
                "Giải tích nhiều biến: Đạo hàm riêng ∂f/∂x, ∂f/∂y; Vector Gradient ∇f.",
                "Cực trị tự do hàm 2 biến: Giải f'_x = f'_y = 0; xét Δ = AC - B² (Δ > 0, A > 0 ⇒ Cực tiểu; Δ > 0, A < 0 ⇒ Cực đại; Δ < 0 ⇒ Điểm yên ngựa).",
                "Cực trị có điều kiện bằng Nhân tử Lagrange: L(x,y,λ) = f(x,y) + λ·g(x,y)."
              ],
              traps: ["Nhầm dấu Δ = AC - B² với Δ của phương trình bậc 2 (ở đây A = f''_xx, B = f''_xy, C = f''_yy)."],
              quiz: [
                { q: "Tại điểm dừng M₀ có A = f''_xx = 2, B = f''_xy = 1, C = f''_yy = 3. Khi đó M₀ là:", o: ["Điểm cực tiểu", "Điểm cực đại", "Điểm yên ngựa", "Chưa kết luận được"], a: 0, w: "Δ = AC - B² = 6 - 1 = 5 > 0 và A = 2 > 0 ⇒ Điểm cực tiểu." }
              ]
            },
            hkii: {
              core: [
                "Tích phân kép đổi sang tọa độ cực: x = r·cos φ, y = r·sin φ, nhớ nhân Jacobian |J| = r!",
                "Chuỗi số dương (D'Alembert, Cauchy) & Bán kính hội tụ chuỗi lũy thừa.",
                "Phương trình vi phân tuyến tính cấp 1: y' + P(x)y = Q(x) (nhân tử tích phân e^∫P(x)dx) & PTVP cấp 2 hệ số hằng."
              ],
              traps: ["Đổi biến sang tọa độ cực trong tích phân kép mà QUÊN nhân thêm r vào dxdy = r·dr·dφ!"],
              quiz: [
                { q: "Khi đổi tích phân kép sang tọa độ cực (x = r cosφ, y = r sinφ), yếu tố diện tích dxdy trở thành:", o: ["r dr dφ", "dr dφ", "r² dr dφ", "sinφ dr dφ"], a: 0, w: "Định thức Jacobi |J| = r nên dxdy = r dr dφ." }
              ]
            }
          }
        },
        xstk_it: {
          name: "💻 Xác Suất Thống Kê & Lập Trình",
          terms: {
            gki: {
              core: [
                "Công thức Xác suất đầy đủ & Bayes: P(A_k | B) = P(A_k)·P(B | A_k) / ∑ P(A_i)·P(B | A_i).",
                "Lập trình C/C++/Python: Vòng lặp, hàm, mảng 1–2 chiều và độ phức tạp Big-O."
              ],
              traps: ["Lỗi truy cập mảng vượt chỉ số a[n] (mảng n phần tử chỉ có chỉ số từ 0 đến n - 1)."],
              quiz: [
                { q: "Trong C/C++/Python, mảng có n phần tử thì chỉ số hợp lệ chạy từ:", o: ["0 đến n - 1", "1 đến n", "0 đến n", "1 đến n - 1"], a: 0, w: "Zero-based indexing: phần tử đầu là 0, cuối là n - 1." }
              ]
            },
            hki: {
              core: [
                "Biến ngẫu nhiên: Kỳ vọng E(X) = ∑ x_i·p_i; Phương sai Var(X) = E(X²) - [E(X)]².",
                "Phân phối Nhị thức B(n,p) (E=np, Var=npq), Poisson P(λ) và Chuẩn tắc N(0,1).",
                "Đệ quy & Bảng băm (Hash Map / dict) giảm độ phức tạp từ O(n²) xuống O(n)."
              ],
              traps: ["Quên bình phương E(X) trong công thức Var(X) = E(X²) - [E(X)]²; hoặc đệ quy thiếu điều kiện dừng gây Stack Overflow."],
              quiz: [
                { q: "Nếu X ~ B(n = 10, p = 0.4) thì kỳ vọng E(X) và phương sai Var(X) lần lượt là:", o: ["4 và 2.4", "4 và 1.6", "6 và 2.4", "10 và 0.4"], a: 0, w: "E(X) = np = 4; Var(X) = np(1-p) = 10 × 0.4 × 0.6 = 2.4." }
              ]
            },
            gkii: {
              core: [
                "Ước lượng khoảng tin cậy cho kỳ vọng μ: x̄ ± z_(α/2)·(σ/√n) (hoặc t_(α/2; n-1)·s/√n khi chưa biết σ).",
                "Cấu trúc dữ liệu Ngăn xếp (Stack - LIFO), Hàng đợi (Queue - FIFO) & Cây nhị phân tìm kiếm (BST)."
              ],
              traps: ["Chưa biết độ lệch chuẩn tổng thể σ và mẫu nhỏ n < 30 nhưng lại tra bảng Chuẩn z thay vì phân phối Student t(n-1)."],
              quiz: [
                { q: "Cấu trúc dữ liệu nào hoạt động theo nguyên tắc LIFO (Vào sau – Ra trước)?", o: ["Stack (Ngăn xếp)", "Queue (Hàng đợi)", "Linked List", "Graph"], a: 0, w: "Stack: Last In, First Out." }
              ]
            },
            hkii: {
              core: [
                "Kiểm định giả thuyết thống kê: Nếu p-value < α ⇒ Bác bỏ H₀ (chấp nhận H₁); Sai lầm loại I = bác bỏ H₀ khi H₀ đúng (xác suất α).",
                "Hồi quy tuyến tính OLS (y = β₀ + β₁x) & Hệ số xác định R².",
                "SQL & Cơ sở dữ liệu: SELECT ... FROM ... JOIN ... WHERE ... GROUP BY ... HAVING ... ORDER BY."
              ],
              traps: ["Trong SQL dùng hàm gộp COUNT/AVG ngay trong mệnh đề WHERE (SAI — điều kiện trên hàm gộp phải đặt ở HAVING!)."],
              quiz: [
                { q: "Trong kiểm định giả thuyết với mức ý nghĩa α = 0.05, nếu tính được p-value = 0.012 thì kết luận là:", o: ["Bác bỏ giả thuyết H₀", "Chấp nhận H₀", "Chưa đủ dữ liệu", "Tăng α lên 0.1"], a: 0, w: "Vì p-value (0.012) < α (0.05) nên bác bỏ H₀." },
                { q: "Trong SQL, để lọc các nhóm có COUNT(*) > 5 sau GROUP BY ta dùng mệnh đề nào?", o: ["HAVING COUNT(*) > 5", "WHERE COUNT(*) > 5", "ORDER BY COUNT(*) > 5", "LIMIT 5"], a: 0, w: "HAVING lọc trên kết quả đã nhóm của GROUP BY." }
              ]
            }
          }
        },
        daicuong: {
          name: "🏛️ Đại Cương & Kỹ Năng Học Thuật",
          terms: {
            gki: {
              core: [
                "Triết học: Vật chất & Ý thức (Vật chất quyết định ý thức; ý thức tác động trở lại thông qua hoạt động thực tiễn).",
                "2 Nguyên lý (Mối liên hệ phổ biến & Sự phát triển) → Quan điểm Toàn diện, Lịch sử – cụ thể."
              ],
              traps: ["Viết tự luận Triết học chỉ chép lý thuyết mà thiếu phần 'Vận dụng thực tiễn sinh viên / Việt Nam' (chiếm 30–40% điểm câu)."],
              quiz: [
                { q: "Từ nguyên lý về mối liên hệ phổ biến, ta rút ra nguyên tắc phương pháp luận nào?", o: ["Quan điểm toàn diện", "Quan điểm siêu hình", "Quan điểm chủ quan", "Quan điểm bất biến"], a: 0, w: "Mối liên hệ phổ biến đòi hỏi xem xét sự vật trong quan điểm toàn diện và lịch sử - cụ thể." }
              ]
            },
            hki: {
              core: [
                "3 Quy luật cơ bản của phép biện chứng: Lượng – Chất, Thống nhất & Đấu tranh các mặt đối lập (nguồn gốc phát triển), Phủ định của phủ định.",
                "Kinh tế chính trị: Hàng hóa (Giá trị & Giá trị sử dụng), Quy luật giá trị và Giá trị thặng dư (m)."
              ],
              traps: ["Nhầm vai trò 3 quy luật: Mâu thuẫn chỉ NGUỒN GỐC phát triển; Lượng-Chất chỉ CÁCH THỨC; Phủ định của phủ định chỉ KHUYNH HƯỚNG xoáy ốc."],
              quiz: [
                { q: "Quy luật nào chỉ ra NGUỒN GỐC và ĐỘNG LỰC bên trong của sự vận động, phát triển?", o: ["Quy luật Mâu thuẫn", "Quy luật Lượng – Chất", "Quy luật Phủ định của phủ định", "Quy luật cung cầu"], a: 0, w: "Đấu tranh giữa các mặt đối lập là nguồn gốc, động lực của sự phát triển." }
              ]
            },
            gkii: {
              core: [
                "Viết học thuật & Tiểu luận: Cấu trúc IMRaD (Introduction – Methods – Results – Discussion).",
                "Lập luận Claim – Evidence – Warrant và chuẩn trích dẫn APA 7 / IEEE."
              ],
              traps: ["Dùng AI sinh tài liệu tham khảo mà không kiểm chứng DOI thật (rất dễ dính lỗi Fake-Citation bị 0 điểm tiểu luận!)."],
              quiz: [
                { q: "Trong cấu trúc bài báo khoa học IMRaD, chữ 'M' viết tắt của phần nào?", o: ["Methods (Phương pháp nghiên cứu)", "Motivation", "Model", "Management"], a: 0, w: "IMRaD = Introduction, Methods, Results, and Discussion." }
              ]
            },
            hkii: {
              core: [
                "Chiến lược ôn thi tín chỉ theo TT 08/2021/TT-BGDĐT: Ưu tiên học phần trọng số tín chỉ cao & chuẩn đầu ra CLO.",
                "Checklist phòng thi ĐH: Thẻ SV + CCCD, máy tính không thẻ nhớ, phân bổ thời gian theo thang điểm từng câu."
              ],
              traps: ["Dành 70% thời gian cho câu 2 điểm mà bỏ trống câu 4 điểm cuối đề."],
              quiz: [
                { q: "Phương pháp ôn tập hiệu quả nhất trước kỳ thi học kỳ đại học 7 ngày là:", o: ["Active Recall (Tự truy xuất) + Giải đề cũ bấm giờ", "Chỉ đọc lại slide nhiều lần", "Học thức trắng đêm trước ngày thi", "Chép lại nguyên cuốn giáo trình"], a: 0, w: "Active Recall kết hợp giải đề bấm giờ giúp ghi nhớ sâu và phát hiện lỗ hổng thật." }
              ]
            }
          }
        }
      }
    }
  };

  const TERM_LABELS = {
    gki: "Giữa Kỳ 1 (GKI)",
    hki: "Học Kỳ 1 (HKI)",
    gkii: "Giữa Kỳ 2 (GKII)",
    hkii: "Học Kỳ 2 (HKII)"
  };

  let st = { level: "cap1", subj: "toan1", term: "gki", mode: "full", customQuiz: null };
  try {
    const saved = JSON.parse(localStorage.getItem("es_qr_state_v1") || "null");
    if (saved && DB[saved.level]) st = Object.assign(st, saved);
  } catch {}

  function saveSt() {
    try { localStorage.setItem("es_qr_state_v1", JSON.stringify({ level: st.level, subj: st.subj, term: st.term, mode: st.mode })); } catch {}
  }

  function speakText(txt) {
    try {
      window.speechSynthesis?.cancel?.();
      const u = new SpeechSynthesisUtterance(txt);
      u.lang = /[a-zA-Z]{4,}/.test(txt) && st.subj.includes("anh") ? "en-US" : "vi-VN";
      u.rate = 0.95;
      window.speechSynthesis.speak(u);
    } catch {}
  }

  function openModal() {
    let m = document.getElementById("esQuickRevModal");
    if (!m) {
      m = document.createElement("div");
      m.id = "esQuickRevModal";
      m.className = "fixed inset-0 z-[9750] bg-black/75 flex items-center justify-center p-2 sm:p-4";
      m.innerHTML = `
        <div class="w-full max-w-4xl max-h-[92dvh] rounded-2xl bg-slate-950 border border-slate-700 shadow-2xl flex flex-col overflow-hidden text-slate-100">
          <div class="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2">
            <div>
              <h3 class="text-sm sm:text-base font-extrabold text-amber-300">⚡ Ôn Bài Nhanh GKI • HKI • GKII • HKII (Cấp 1 • Cấp 2 • CĐ/ĐH)</h3>
              <p class="text-[11px] text-slate-400">Chọn đúng cấp & kỳ thi — Tóm tắt 1 trang, bẫy dễ mất điểm & tự kiểm tra lấy XP</p>
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" onclick="window.print()" title="In đề cương 1 trang" class="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold">🖨️ In</button>
              <button type="button" onclick="document.getElementById('esQuickRevModal').classList.add('hidden');window.speechSynthesis?.cancel?.()" class="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold">✕ Đóng</button>
            </div>
          </div>
          <div id="esQrControls" class="px-4 py-2.5 bg-slate-900/65 border-b border-slate-800 space-y-2 text-xs shrink-0"></div>
          <div id="esQrContent" class="p-4 overflow-y-auto space-y-4 text-xs flex-1"></div>
        </div>
      `;
      m.addEventListener("click", (e) => { if (e.target === m) { m.classList.add("hidden"); window.speechSynthesis?.cancel?.(); } });
      document.body.appendChild(m);
    }
    m.classList.remove("hidden");
    renderAll();
  }

  function renderAll() {
    const lvObj = DB[st.level] || DB.cap1;
    if (!lvObj.subjects[st.subj]) st.subj = Object.keys(lvObj.subjects)[0];
    saveSt();

    const ctrl = document.getElementById("esQrControls");
    const box = document.getElementById("esQrContent");
    if (!ctrl || !box) return;

    ctrl.innerHTML = `
      <div class="flex flex-wrap items-center gap-1.5">
        ${Object.entries(DB).map(([k, v]) => `<button type="button" data-lv="${k}" class="px-3 py-1.5 rounded-xl font-extrabold transition ${st.level === k ? "bg-amber-500 text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}">${v.name}</button>`).join("")}
        <div class="ml-auto flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
          ${[["5m","⚡ Cấp tốc 5p"],["full","📘 Đầy đủ"],["parent","👨‍👩‍👧 Dò bài"],["paste","📋 Dán đề cương"]].map(([mk, ml]) =>
            `<button type="button" data-md="${mk}" class="px-2.5 py-1 rounded-lg font-bold transition ${st.mode === mk ? "bg-emerald-500 text-slate-950" : "text-slate-300 hover:bg-slate-800"}">${ml}</button>`
          ).join("")}
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        ${Object.entries(TERM_LABELS).map(([tk, tl]) => `<button type="button" data-tm="${tk}" class="px-2.5 py-1 rounded-lg font-extrabold transition ${st.term === tk ? "bg-sky-500 text-slate-950" : "bg-slate-800/80 text-slate-300 hover:bg-slate-700"}">${tl}</button>`).join("")}
        <span class="text-slate-600 mx-0.5">|</span>
        ${Object.entries(lvObj.subjects).map(([sk, sv]) => `<button type="button" data-sj="${sk}" class="px-2.5 py-1 rounded-lg font-bold transition ${st.subj === sk ? "bg-indigo-500 text-white" : "bg-slate-800/80 text-slate-300 hover:bg-slate-700"}">${sv.name}</button>`).join("")}
      </div>
    `;

    ctrl.querySelectorAll("[data-lv]").forEach(b => b.onclick = () => { st.level = b.dataset.lv; st.subj = Object.keys(DB[st.level].subjects)[0]; renderAll(); });
    ctrl.querySelectorAll("[data-tm]").forEach(b => b.onclick = () => { st.term = b.dataset.tm; renderAll(); });
    ctrl.querySelectorAll("[data-sj]").forEach(b => b.onclick = () => { st.subj = b.dataset.sj; renderAll(); });
    ctrl.querySelectorAll("[data-md]").forEach(b => b.onclick = () => { st.mode = b.dataset.md; renderAll(); });

    const subjObj = lvObj.subjects[st.subj];
    const pack = subjObj.terms[st.term];

    // Mode 4: Paste custom syllabus (great for CĐ/ĐH or specific class outlines)
    if (st.mode === "paste") {
      box.innerHTML = `
        <div class="p-4 rounded-2xl bg-slate-900 border border-emerald-500/40 space-y-3">
          <div class="font-extrabold text-emerald-300 text-sm">📋 Dán Đề Cương Lớp / Giáo Trình Đại Học → Tự Tách Ý Chính & Tạo Thẻ Dò Bài</div>
          <textarea id="qrPasteInp" rows="5" placeholder="Dán nội dung đề cương của thầy cô vào đây (mỗi dòng 1 khái niệm/công thức, ví dụ:\nĐịnh luật Ôm: I = U / R\nKhởi nghĩa Hai Bà Trưng: Năm 40 sau Công nguyên\nĐạo hàm ln(x): 1/x với x > 0)" class="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-white"></textarea>
          <button type="button" id="qrGenBtn" class="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold">⚡ Tạo Thẻ Ôn Cấp Tốc</button>
          <div id="qrGenOut" class="space-y-2 pt-1"></div>
        </div>
      `;
      document.getElementById("qrGenBtn").onclick = () => {
        const lines = document.getElementById("qrPasteInp").value.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
        if (!lines.length) return;
        const cards = lines.map((ln, i) => {
          const parts = ln.split(/[:\-–=]/);
          const head = parts[0].trim();
          const tail = parts.slice(1).join(": ").trim() || ln;
          return `<div class="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
            <div><span class="text-amber-300 font-extrabold">${i + 1}. ${head}</span><div class="qr-ans hidden text-emerald-300 mt-1">👉 ${tail}</div></div>
            <button type="button" onclick="this.parentElement.querySelector('.qr-ans').classList.toggle('hidden')" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 font-bold shrink-0">Hiện / Ẩn</button>
          </div>`;
        }).join("");
        document.getElementById("qrGenOut").innerHTML = cards;
      };
      return;
    }

    // Mode 3: Parent / Peer Oral Quiz Mode (large text, answer hidden until tapped)
    if (st.mode === "parent") {
      box.innerHTML = `
        <div class="p-4 rounded-2xl bg-slate-900 border border-indigo-500/40 space-y-3">
          <div class="text-sm font-extrabold text-indigo-300">👨‍👩‍👧 Chế Độ Dò Bài Nhanh (Phụ huynh / Bạn cùng bàn hỏi – Đáp án ẩn chống liếc sớm)</div>
          <div class="space-y-3">
            ${pack.quiz.map((qz, idx) => `
              <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div class="flex items-start justify-between gap-2">
                  <div class="text-sm sm:text-base font-extrabold text-white">Câu ${idx + 1}: ${qz.q}</div>
                  <button type="button" data-spk="${idx}" class="px-2.5 py-1 rounded-lg bg-slate-800 text-sky-300 font-bold shrink-0">🔊 Đọc</button>
                </div>
                <div id="pAns-${idx}" class="hidden p-3 rounded-lg bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-sm">
                  <strong>✅ Đáp án đúng: ${qz.o[qz.a]}</strong><div class="text-xs text-slate-300 mt-0.5">${qz.w}</div>
                </div>
                <div class="flex gap-2 pt-1">
                  <button type="button" onclick="document.getElementById('pAns-${idx}').classList.toggle('hidden')" class="px-3 py-1.5 rounded-lg bg-indigo-500 text-white font-extrabold">👁️ Hiện đáp án</button>
                  <button type="button" data-pok="${idx}" class="px-3 py-1.5 rounded-lg bg-emerald-600/30 border border-emerald-400/40 text-emerald-200 font-bold">Thuộc rồi (+15 XP)</button>
                  <button type="button" data-png="${idx}" class="px-3 py-1.5 rounded-lg bg-rose-600/30 border border-rose-400/40 text-rose-200 font-bold">Chưa thuộc (Lưu sổ)</button>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      `;
      box.querySelectorAll("[data-spk]").forEach(b => b.onclick = () => speakText(pack.quiz[+b.dataset.spk].q));
      box.querySelectorAll("[data-pok]").forEach(b => b.onclick = () => {
        window.EduSuiteMega?.addXPAndCoins?.(15, 10, 0);
        b.textContent = "✅ Đã cộng 15 XP!"; b.disabled = true;
      });
      box.querySelectorAll("[data-png]").forEach(b => b.onclick = () => {
        const qz = pack.quiz[+b.dataset.png];
        window.EduSuiteMega?.logWrongAnswer?.(qz.q, qz.o[qz.a] + " — " + qz.w, `${subjObj.name} (${st.term.toUpperCase()})`);
        b.textContent = "📕 Đã lưu Sổ Câu Sai"; b.disabled = true;
      });
      return;
    }

    // Mode 1 (5m speed) & Mode 2 (Full)
    const isC1 = st.level === "cap1";
    const textScale = isC1 ? "text-sm leading-relaxed" : "text-xs leading-relaxed";
    box.innerHTML = `
      <div class="grid grid-cols-1 ${st.mode === "5m" ? "" : "md:grid-cols-12"} gap-3">
        <div class="${st.mode === "5m" ? "" : "md:col-span-7"} p-4 rounded-2xl bg-slate-900 border border-sky-500/40 space-y-2.5 ${textScale}">
          <div class="flex items-center justify-between">
            <span class="font-extrabold text-sky-300 text-sm">📌 Trọng Tâm Cốt Lõi — ${subjObj.name} (${TERM_LABELS[st.term]})</span>
            <button type="button" id="qrReadCore" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-bold">🔊 Nghe đọc</button>
          </div>
          <ul class="space-y-1.5 text-slate-200 list-disc pl-4">
            ${pack.core.map(c => `<li>${c}</li>`).join("")}
          </ul>
        </div>
        <div class="${st.mode === "5m" ? "" : "md:col-span-5"} p-4 rounded-2xl bg-slate-900 border border-rose-500/40 space-y-2 ${textScale}">
          <div class="font-extrabold text-rose-300 text-sm">⚠️ Bẫy Hay Mất Điểm Trong Đề</div>
          <ul class="space-y-1.5 text-rose-100/90 list-disc pl-4">
            ${pack.traps.map(t => `<li>${t}</li>`).join("")}
          </ul>
        </div>
      </div>

      <div class="p-4 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="font-extrabold text-amber-300 text-sm">⚡ Tự Kiểm Tra Nhanh (${pack.quiz.length} câu sát đề ${st.term.toUpperCase()})</span>
          <span class="text-[11px] text-slate-400">Làm đúng nhận XP &amp; Thức ăn Linh Thú • Câu sai tự lưu vào Sổ Câu Sai</span>
        </div>
        <div id="qrQuizWrap" class="space-y-3">
          ${pack.quiz.map((qz, qi) => `
            <div class="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div class="${isC1 ? "text-sm sm:text-base" : "text-xs sm:text-sm"} font-bold text-white">Câu ${qi + 1}: ${qz.q}</div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                ${qz.o.map((opt, oi) => `
                  <button type="button" data-qi="${qi}" data-oi="${oi}" class="qr-opt p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left font-bold transition">
                    ${["A","B","C","D"][oi]}. ${opt}
                  </button>
                `).join("")}
              </div>
              <div id="qrExp-${qi}" class="hidden text-xs pt-1"></div>
            </div>
          `).join("")}
        </div>
      </div>
    `;

    document.getElementById("qrReadCore").onclick = () => speakText(pack.core.join(". "));

    let answered = 0, correct = 0;
    box.querySelectorAll(".qr-opt").forEach((btn) => {
      btn.onclick = () => {
        const qi = +btn.dataset.qi, oi = +btn.dataset.oi;
        const qz = pack.quiz[qi];
        const parent = btn.parentElement;
        if (parent.dataset.locked) return;
        parent.dataset.locked = "1";
        answered++;

        const exp = document.getElementById(`qrExp-${qi}`);
        exp.classList.remove("hidden");
        if (oi === qz.a) {
          correct++;
          btn.className = "qr-opt p-2.5 rounded-xl bg-emerald-600 border border-emerald-300 text-white text-left font-extrabold";
          exp.innerHTML = `<span class="text-emerald-300 font-bold">✅ Chính xác! ${isC1 ? "⭐⭐⭐ Giỏi lắm!" : ""}</span> <span class="text-slate-300">${qz.w}</span>`;
          window.EduSuiteMega?.addXPAndCoins?.(20, 10, answered === pack.quiz.length && correct === pack.quiz.length ? 1 : 0);
        } else {
          btn.className = "qr-opt p-2.5 rounded-xl bg-rose-700 border border-rose-300 text-white text-left font-bold";
          parent.querySelector(`[data-oi="${qz.a}"]`).className = "qr-opt p-2.5 rounded-xl bg-emerald-700/80 border border-emerald-400 text-white text-left font-extrabold";
          exp.innerHTML = `<span class="text-rose-300 font-bold">❌ Chưa đúng (đã lưu vào 📕 Sổ Câu Sai):</span> <span class="text-slate-200">${qz.w}</span>`;
          window.EduSuiteMega?.logWrongAnswer?.(qz.q, qz.o[qz.a] + " — " + qz.w, `${subjObj.name} (${st.term.toUpperCase()})`);
        }
      };
    });
  }

  // Add 1 clean button on Study Hub bar + inside discreet corner menu (no clutter!)
  const catBar = document.getElementById("esStudyCategoryBar");
  if (catBar) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-extrabold transition";
    b.innerHTML = "🎓 Ôn Thi Cấp 1•2•ĐH";
    b.onclick = openModal;
    catBar.insertBefore(b, catBar.children[2] || null);
  }

  const dockMenu = document.getElementById("esDockMenu");
  if (dockMenu) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "px-3 py-1.5 rounded-full bg-slate-900/95 border border-amber-400/50 text-amber-200 text-[11px] font-extrabold shadow-lg";
    b.innerHTML = "🎓 Ôn Nhanh Cấp 1 • 2 • ĐH";
    b.onclick = () => { dockMenu.classList.add("hidden"); openModal(); };
    dockMenu.insertBefore(b, dockMenu.firstChild);
  }

  window.EduSuiteQuickReview = { openModal };
})();
