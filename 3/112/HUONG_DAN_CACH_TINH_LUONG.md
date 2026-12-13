# Hướng dẫn cách tính lương theo vị trí nhân viên

Tài liệu mô tả cách chương trình đang tính phiếu lương cá nhân và báo cáo tổng hợp MS06, theo mã nguồn tại ngày 07/12/2026.

Nguồn đối chiếu:

- [Hrmsbaocaophieuluongnv.js](Hrmsbaocaophieuluongnv.js): chọn kỳ lương, hợp đồng, mức lương, tính thu nhập và khấu trừ của nhân viên.
- [MonthlyMS06Report.js](MonthlyMS06Report.js): nạp dữ liệu theo lô và tính báo cáo tổng hợp theo cách của phiếu cá nhân.
- [MonthlyMS06Report.html](MonthlyMS06Report.html): trình bày các cột, tổng cộng và trạng thái đối soát.
- [Kiểm thử đối chiếu MS06 với phiếu cá nhân](../../../tests/ms06-payroll.test.cjs).

**Phạm vi:** đây là diễn giải hành vi của code. Các tỷ lệ, ngưỡng và mức tiền dưới đây là giá trị mặc định trong chương trình, không phải xác nhận về quy định pháp luật hiện hành. Công thức được cấu hình riêng trong dữ liệu có thể thay thế các giá trị mặc định đó.

## 1. Đọc nhanh theo từng vị trí

| Vị trí/nhóm | Cách tính lương cơ bản | Phụ cấp khi không khai công thức riêng | KPI và điểm cần chú ý |
| --- | --- | --- | --- |
| BA cố định | Lương tháng chia 26, nhân số công thường được trả | Theo ngày công hoặc trả nguyên mức tùy loại phụ cấp | Đọc công thức KPI 1–4 của vị trí trong `mucluong.kpi`; không có tỷ lệ thưởng cố định trong JavaScript |
| BA Moving | Theo công thức lương tháng nếu mã/tên vị trí không có chữ `part` | Như BA cố định | Công thức có thể dùng biến tác phong; biến này hiện mặc định 100 điểm |
| BA part-time | Đơn giá ngày nhân công thường | Mức phụ cấp nhân tổng công thực tế | Chỉ tính KPI được khai; không tự bắt buộc ba dòng KPI |
| TF / Task Force | Theo công thức lương tháng nếu mã/tên vị trí không có chữ `part` | Như nhóm lương tháng | Hiện lấy chỉ tiêu và sản lượng của chính nhân viên, chưa cộng đội do TF quản lý |
| TL và vị trí khác | Theo công thức lương tháng nếu mã/tên vị trí không có chữ `part` | Như nhóm lương tháng | Lấy mức lương và công thức của đúng mã vị trí; code chưa có bộ tính riêng cho TL |

Điều kiện quyết định nhánh part-time là mã vị trí hoặc tên vị trí chứa `part`, không phân biệt hoa/thường. Ví dụ `BA_PartTime` và `BA Part time` thuộc nhánh này; riêng mã `BA_` không tự được coi là part-time.

Tên nhóm trên MS06 còn dùng để đặt tiêu đề cột. Ví dụ, cột KPI 3 của BA cố định được trình bày là vượt khoán, còn Moving là tác phong/hình ảnh. **Tên cột không tạo ra công thức thưởng:** số tiền thực tế vẫn do `mucluong.kpi` quyết định.

## 2. Chương trình chọn kỳ và mức lương thế nào?

### Kỳ lương

- Phiếu cá nhân chọn tháng gần nhất có bản ghi `diluong`, không vượt quá tháng hiện tại.
- Nếu có nhiều lần đi lương trong cùng tháng, chương trình cộng các khoản của cùng kỳ; số đã chuyển là tổng `sotien`, giảm trừ khác là tổng `giamtrukhac`.
- Nếu nhân viên chưa có kỳ đi lương phù hợp, phiếu cá nhân hiển thị các khoản bằng 0 và báo chưa có dữ liệu đi lương.
- MS06 lấy tháng/năm do người lập chọn. Nhân viên chưa có `diluong` trong tháng đó được để trống phần tính lương và đánh dấu cần đối soát.

Khi so sánh hai màn hình, cần chọn cùng tháng/năm; phiếu cá nhân mặc định có thể đang mở kỳ gần nhất khác với kỳ MS06.

### Hợp đồng và vị trí

1. Tìm hồ sơ `ba_ungvien` theo mã nhân viên; ưu tiên hồ sơ có trạng thái `OFFICIAL`.
2. Tìm hợp đồng `ba_hopdong` qua ID ứng viên `mauv`. Trường `ba_hopdong.manhanvien` lưu ID ứng viên, không phải mã nhân viên hiển thị.
3. Xét hợp đồng đã bắt đầu trước hoặc trong tháng, chưa thôi việc trước tháng đó; ưu tiên hợp đồng còn hạn rồi đến hợp đồng bắt đầu mới hơn.
4. Lấy vị trí và khu vực từ hợp đồng; nếu thiếu thì dùng hồ sơ ứng viên. Đối tác lấy từ hợp đồng.

Theo hành vi hiện tại, hợp đồng đã hết hạn vẫn có thể được chọn làm phương án dự phòng nếu không có hợp đồng còn hạn phù hợp. Không tự hiểu rằng chương trình luôn loại toàn bộ hợp đồng hết hạn.

### Bảng lương và mức lương

Chương trình chọn `bangluong` giao với tháng tính lương, phù hợp đối tác và nhóm phí sinh hoạt của khu vực. Bảng có khai nhóm phí sinh hoạt được ưu tiên hơn bảng để trống; sau đó ưu tiên ngày bắt đầu mới hơn. Cuối cùng, bảng được chọn phải có dòng `mucluong` cho đúng `mavitrilv`.

```text
L = mucluong.luongcoban × mucluong.hesoluong
```

Nếu hệ số lương để trống thì dùng 1. `L` là lương tháng của nhánh thông thường, nhưng là đơn giá ngày của nhánh part-time.

Mức tiền của BA cố định, Moving, TF hoặc TL phải đọc từ dòng mức lương đã được chọn. Mã nguồn không chứa danh sách đầy đủ các mức tiền/công thức đang lưu trong cơ sở dữ liệu.

## 3. Ngày công và các biến dùng chung

Phiếu cá nhân và MS06 đều đọc `chamcong_v` theo nhân viên, tháng/năm và `dulieu = 0`. Công đi làm lấy từ trường `cong` do SQL tính theo thời gian Check IN/OUT, không lấy giá trị số trong `chamcong`. Các dòng JOIN trùng được bỏ theo `idchamcong` trước khi cộng công.

SQL trả `cong = 0` khi chưa Check OUT hoặc thời gian dưới 90 phút; từ 90 đến dưới 240 phút trả `0.5`; từ 240 phút trở lên trả `1`. Các dòng cùng ngày được cộng rồi giới hạn tối đa một công/người/ngày; giá trị âm không được cộng. Mã `KL` là phép; các mã `LE`, `TET`, `NGHIBU`, `NGHICTY` là ngày lễ/tết.

| Ký hiệu trong tài liệu | Ý nghĩa |
| --- | --- |
| `C` | Tổng công số trong tháng, đã cộng và giới hạn theo từng ngày |
| `H` | Công đi làm trong những ngày được chương trình nhận diện là ngày lễ |
| `R` | Số ngày nghỉ lễ quy đổi: mỗi ngày lễ đóng góp `1 − công đi làm ngày đó` |
| `P` | Số ngày phép được hỗ trợ lương sau khi áp dụng cấu hình |
| `Cthuong` | `MAX(0, C − H)` |
| Công chuẩn | 26 |
| Công dùng cho KPI (`ngaycong`) | `MIN(26, MAX(0, C − H))` |

Thâm niên là số tháng tròn từ ngày bắt đầu hợp đồng sớm nhất trong tập hợp đồng đã bắt đầu đến cuối tháng tính lương, tối thiểu bằng 0. Việc có thưởng thâm niên hay không phụ thuộc công thức phụ cấp/KPI; chương trình không tự cộng tiền chỉ vì đủ sáu tháng.

## 4. Công thức lương cơ bản theo vị trí

### BA cố định, Moving, TF, TL và các vị trí hưởng lương tháng

```text
Lương ngày = L / 26
Công thường được trả = MIN(Cthuong, MAX(0, 26 − P − R − H))
Lương cơ bản thực trả = ROUND(Lương ngày × Công thường được trả)
```

Phép có lương và ngày lễ được trả ở các khoản riêng, nên được trừ khi xác định phần công thường được trả. KPI sử dụng công thường tối đa 26, có thể khác số công được dùng để trả riêng khoản lương cơ bản.

Ví dụ minh họa, chưa tính phụ cấp, KPI và khấu trừ:

| Dữ liệu | Kết quả |
| --- | --- |
| Lương tháng 6.500.000đ; 26 công thường; không phép/lễ | Lương cơ bản 6.500.000đ |
| Lương tháng 6.500.000đ; 20 công thường; không phép/lễ | Lương cơ bản 5.000.000đ |
| Lương tháng 6.500.000đ; 24 công thường; 2 ngày phép được hỗ trợ; không lễ | Lương cơ bản 6.000.000đ, hỗ trợ phép 500.000đ |

Moving, TF và TL không có phép nhân lương cơ bản riêng trong code. Sự khác biệt về số tiền chủ yếu đến từ mức lương, hệ số, phụ cấp, hợp đồng và công thức KPI của vị trí.

### BA part-time

```text
Lương ngày = L
Lương cơ bản thực trả = ROUND(L × Cthuong)
```

Ví dụ đơn giá ngày 250.000đ, làm 10 công thường, không lễ: lương cơ bản là 2.500.000đ. Nhánh này không chia đơn giá cho 26 và không áp dụng giới hạn công thường được trả của nhánh lương tháng.

Part-time vẫn đi qua các bước tính phép, lễ, bảo hiểm, sinh nhật và thuế. Việc phát sinh khoản nào do dữ liệu và công thức quyết định; không có quy tắc chung rằng mọi part-time đều được miễn toàn bộ khấu trừ.

## 5. Phụ cấp

Phụ cấp lấy từ `phucap` theo đúng vị trí và bảng lương đã chọn, kết hợp thuộc tính trong `loaiphucap`.

| Trường hợp, theo thứ tự ưu tiên | Cách tính từng khoản |
| --- | --- |
| Có `phucap.congthuc` | Chạy công thức, trong đó `sotien` là mức tiền cấu hình |
| Không có công thức, nhân viên thuộc nhánh part-time | `sotien × C` |
| Không có công thức, nhánh lương tháng, loại phụ cấp tính theo ngày | `sotien / 26 × MIN(C, 26)` |
| Không có công thức, nhánh lương tháng, phụ cấp không tính theo ngày | Trả nguyên `sotien` |

Mỗi khoản được làm tròn đến đồng. Các khoản có thể gồm điện thoại, ăn ca, công tác phí, xăng xe, trang điểm, khu vực hoặc thâm niên, tùy dữ liệu đã khai.

Nếu loại phụ cấp có cột đánh dấu đóng thuế, chương trình dùng cột đó để phân loại chịu thuế/không chịu thuế. Nếu không tìm được cột này, điện thoại, ăn ca và công tác phí được mặc định là không chịu thuế; các loại còn lại được mặc định là chịu thuế.

Nếu loại phụ cấp được đánh dấu đóng BHXH, mức cộng vào căn cứ đóng là `ROUND(sotien)` của khoản đó, không phải số phụ cấp đã trả sau khi tính theo công. Các cờ được nhận là đúng khi có giá trị `true`, `1`, chuỗi `"1"` hoặc chuỗi `"true"` không phân biệt hoa/thường; ký hiệu `X` không thuộc nhóm này.

## 6. KPI 1–4 và sản lượng

### Các biến đầu vào

| Biến công thức | Bí danh | Giá trị |
| --- | --- | --- |
| `congchuan` | `k1` | 26 |
| `ngaycong` | `k2` | Công thường dùng cho KPI, tối đa 26 |
| `khoan` | `k3` | Tổng chỉ tiêu từ chi tiết chỉ tiêu |
| `thucdat` | `k4` | Tổng sản lượng thực đạt sau quy đổi |
| `khoantd` | `k5` | Tổng chỉ tiêu của các dòng được đánh dấu trọng điểm |
| `thucdattd` | `k6` | Sản lượng của các mã sản phẩm có chỉ tiêu trọng điểm |
| `tacphong` | `k7` | Mặc định 100 điểm |
| `tyledat` | `k8` | Thực đạt / khoán × 100 |
| `tyletd` | `k9` | Thực đạt trọng điểm / khoán trọng điểm × 100 |

Chỉ tiêu và thực đạt hiển thị trong `k3`–`k6` được làm tròn hai chữ số thập phân. Tỷ lệ tính từ số liệu trước bước làm tròn đó, cắt xuống hai chữ số thập phân; chỉ tiêu không lớn hơn 0 thì tỷ lệ bằng 0. Tỷ lệ có thể vượt 100%.

Sản lượng được tính riêng theo lượt chấm công và mã sản phẩm:

```text
Số lượng bán = MAX(0, tồn đầu + tổng nhập thêm − tồn cuối)
Sản lượng quy đổi = Số lượng bán / sanpham.ket
```

`daucuoi = 0` là tồn đầu, `1` là tồn cuối, `2` là nhập thêm. Chỉ lượt có tồn cuối mới được tính bán. Tồn đầu và tồn cuối lấy dòng đầu tiên của mỗi loại; nhập thêm được cộng. Số lượng đầu vào được chặn tối thiểu bằng 0.

Nếu thiếu hệ số `ket` hợp lệ, phiếu tạm dùng số lượng bán chưa chia làm sản lượng và báo thiếu quy đổi; MS06 đánh dấu dòng cần đối soát. Dòng trọng điểm dùng cùng quy tắc đọc cờ ở phần phụ cấp, không tự hiểu `X` là đúng.

### Công thức thưởng của từng vị trí

Ô `mucluong.kpi` có thể chứa tối đa bốn khoản, ví dụ cú pháp:

```text
kpi1=biểu_thức_1;kpi2=biểu_thức_2;kpi3=biểu_thức_3;kpi4=biểu_thức_4
```

Mỗi kết quả được làm tròn đến đồng, không thấp hơn 0. Nếu biểu thức tham chiếu `khoan`/`k3` hoặc `khoantd`/`k5` mà chỉ tiêu tương ứng bằng 0, khoản đó được trả 0. Công thức sai được đánh dấu chưa áp dụng và tạm tính 0.

| Nhóm | Cách hiểu đúng trong bản hiện tại |
| --- | --- |
| BA cố định | MS06 trình bày KPI 1 theo sản lượng đạt khoán, KPI 2 theo trọng điểm, KPI 3 theo vượt khoán. Ngưỡng đạt, đơn giá và điều kiện trả phải xem công thức thực tế của vị trí |
| Moving | Nếu công thức dùng `tacphong`/`k7`, đang sử dụng 100 điểm mặc định. MS06 đánh dấu cần đối soát trường hợp này |
| Part-time | Có thể không có KPI; nếu cấu hình có KPI thì vẫn tính theo biểu thức đã khai |
| TF | Hàm `dsNhanVienSanLuong` hiện chỉ trả chính mã nhân viên; chưa có bước lấy danh sách đội để cộng sản lượng. MS06 đánh dấu TF cần đối soát |
| TL và vị trí khác | Dùng công thức theo mã vị trí. Không tự cộng sản lượng cấp dưới chỉ vì chức danh là quản lý |

Không thể suy ra đơn giá/thang thưởng thực tế của từng vị trí chỉ từ tên chức danh hoặc tiêu đề cột MS06. Muốn lập bảng chính sách tiền cụ thể cần trích thêm các dòng `mucluong`, `phucap` và `loaiphucap` đang áp dụng.

## 7. Phép có lương, lễ/Tết và sinh nhật

### Phép có lương

Số ngày phép gốc là số ngày khác nhau được chấm mã `KL`. Tất cả các ngày `KL` vẫn được ghi nhận là ngày nghỉ phép, nhưng mỗi tháng chỉ được hưởng lương tối đa một ngày. Ô `mucluong.hotroluong` chỉ quyết định có bật hỗ trợ phép hay không:

- Để trống: không tính hỗ trợ phép.
- Có cấu hình ngày phép: hỗ trợ tối đa một ngày `KL` thực tế trong tháng, dù nhân viên nghỉ nhiều lần.
- Biểu thức khác: kết quả công thức được hiểu là số ngày hỗ trợ, chặn tối thiểu bằng 0 và vẫn giới hạn tối đa một ngày.

```text
Tiền hỗ trợ phép = ROUND(Lương ngày × Số ngày được hỗ trợ)
```

Nhánh lương tháng dùng `L / 26`; part-time dùng `L`. Cột AW của MS06 hiển thị khoản tiền này, không hiển thị số ngày.

### Lễ/Tết

Ngày lễ được xác định từ bảng `ngayle`; thông thường chỉ lấy những ngày sau mốc làm đủ một tháng từ ngày bắt đầu sớm nhất và không sau ngày thôi việc. Nếu không có ngày bắt đầu, code hiện không áp được điều kiện đủ một tháng. Các mã chấm công `LE`, `TET`, `NGHIBU`, `NGHICTY` được bổ sung trực tiếp vào danh sách lễ, kể cả khi ngày đó chưa có trong bảng.

Hệ số lấy từ `ngayle.hesoluong`, mặc định bằng 3. Nếu nhiều khai báo trùng ngày thì lấy hệ số cao nhất.

Công thức lễ mặc định:

```text
Tiền nghỉ lễ = Lương ngày × Số ngày nghỉ lễ quy đổi
Tiền làm lễ = Tổng từng ngày (Lương ngày × Công đi làm lễ × Hệ số ngày đó)
Thưởng lễ = 200.000 × Số ngày lễ được nhận diện
Tiền lễ/Tết = ROUND(Tiền nghỉ lễ + Tiền làm lễ + Thưởng lễ)
```

Phần công đi làm lễ được tách khỏi lương cơ bản thường. Công thức `mucluong.letet` có thể thay thế cách tính mặc định.

Ví dụ lương ngày 250.000đ, có một ngày lễ hệ số 3: nghỉ cả ngày thì khoản lễ mặc định là 450.000đ; làm đủ một công lễ thì khoản lễ là 950.000đ. Ví dụ giả định ngày lễ đã được chương trình nhận diện và không có công thức riêng.

### Sinh nhật

Công thức mặc định trả 200.000đ khi nhân viên có khoản BHXH bị trừ lớn hơn 0 và tháng sinh trùng tháng lương; trường hợp khác bằng 0. Ô `mucluong.sinhnhat` có thể thay thế công thức này.

## 8. BHXH, công đoàn và thuế theo công thức mặc định

Các công thức tại `mucluong.bhxh`, `congdoan`, `tntt`, `thuetncn` được ưu tiên nếu có khai báo; để trống thì sử dụng mẫu trong code. Công thức sai không tự quay về mẫu mà được báo chưa áp dụng.

### BHXH và công đoàn

```text
Mức đóng = L + Tổng mức phụ cấp được đánh dấu đóng BHXH
```

| Khoản | Điều kiện và cách tính mặc định |
| --- | --- |
| BHXH nhân viên | Loại hợp đồng 1 hoặc 2 và `ngaycong + ngayle >= 12,5`: trừ 10,5% mức đóng |
| BHXH công ty | Nếu phần nhân viên lớn hơn 0: tính 21,5% mức đóng |
| Đoàn phí nhân viên | Nếu có BHXH nhân viên: trừ 1% mức đóng |
| Kinh phí công đoàn công ty | Nếu có BHXH nhân viên: tính 2% mức đóng |

Trong điều kiện BHXH, `ngaycong` là công KPI đã bỏ công làm lễ và giới hạn 26; `ngayle` là số ngày nghỉ lễ quy đổi. Ngày phép không được tự cộng vào điều kiện này.

Loại hợp đồng: 1 không thời hạn, 2 có thời hạn, 3 giao khoán, 4 dịch vụ, 5 thử việc. Theo mẫu, các loại 3–5 và loại chưa khai không đóng BHXH. Các biến `ngaylam`, `ngaybhxh` có được chuẩn bị cho công thức riêng, nhưng mẫu BHXH không dùng chúng.

### Người phụ thuộc và thu nhập tính thuế

Người phụ thuộc được đọc theo các ID hồ sơ ứng viên của nhân viên. Chương trình khử trùng theo CCCD; nếu thiếu thì dùng họ tên và ngày sinh. Hiện không có bước xét thời gian hiệu lực đăng ký giảm trừ.

```text
Thu nhập chịu thuế = Tổng thu nhập − Phụ cấp không chịu thuế
Giảm trừ bản thân mặc định = 15.500.000đ
Giảm trừ mỗi người phụ thuộc mặc định = 6.200.000đ
Thu nhập tính thuế = ROUND(Thu nhập chịu thuế − BHXH nhân viên
                          − Giảm trừ bản thân − Số người phụ thuộc × Giảm trừ mỗi người)
```

Thu nhập tính thuế có thể hiển thị số âm; chương trình không chặn khoản này về 0 ở bước tính `tntt`.

### Thuế TNCN

Nếu có BHXH nhân viên, công thức mẫu tính số thuế bằng giá trị lớn nhất của:

```text
0
A × 5%
A × 10% − 500.000
A × 20% − 3.500.000
A × 30% − 9.500.000
A × 35% − 14.500.000
```

Trong ô thuế mẫu, `A` được tính lại bằng thu nhập chịu thuế trừ BHXH nhân viên, 15.500.000đ và 6.200.000đ cho mỗi người phụ thuộc. Vì vậy, sửa riêng công thức ô `tntt` không tự thay đổi biểu thức tính lại `A` trong ô thuế mẫu.

Nếu không có BHXH nhân viên: thu nhập chịu thuế dưới 5.000.000đ thì thuế bằng 0; từ 5.000.000đ trở lên thì thuế bằng 10% thu nhập chịu thuế. Thuế cuối cùng được làm tròn đến đồng và không thấp hơn 0.

## 9. Tổng thu nhập, thực nhận và tổng chi phí

```text
Tổng thu nhập = Lương cơ bản thực trả + Tổng phụ cấp + Tổng KPI 1–4
               + Hỗ trợ phép + Lễ/Tết + Sinh nhật

Tổng khấu trừ = BHXH nhân viên + Đoàn phí nhân viên + Thuế TNCN + Giảm trừ khác

Thực nhận = Tổng thu nhập − Tổng khấu trừ

Tổng chi phí = Tổng thu nhập + BHXH công ty + Kinh phí công đoàn công ty
```

Giảm trừ khác lấy từ `diluong.giamtrukhac`. Số đã chuyển lấy từ `diluong.sotien` và được trình bày riêng; không bị trừ thêm lần nữa khỏi thực nhận. Nếu tổng thu và tổng khấu trừ đều bằng 0, thực nhận được tạm lấy theo số đã chuyển, kèm thông báo.

Các khoản thu được làm tròn đến đồng khi đưa vào phiếu. Vì vậy, khi đối chiếu nên cộng các khoản đã làm tròn, thay vì cộng số lẻ trung gian rồi chỉ làm tròn một lần ở cuối.

### Đối chiếu các cột MS06

| Cột | Nội dung |
| --- | --- |
| O | Lương cơ bản thực trả |
| U | Tổng phụ cấp |
| Y, AC, AE, BL | KPI 1, KPI 2, KPI 3, KPI 4 |
| AF | Tổng lương cơ bản, phụ cấp và KPI 1–4; chưa gồm phép, lễ/Tết, sinh nhật |
| AG, AH | BHXH và công đoàn phía công ty |
| AI, AW | Cùng khoản tiền hỗ trợ phép, được trình bày ở hai phần; không cộng hai lần |
| AJ | Tiền lễ/Tết |
| AN | Tiền sinh nhật |
| AK | Tổng chi phí, đã gồm sinh nhật và KPI 4 |
| AL, AM, AU, BM | BHXH nhân viên, đoàn phí, thuế TNCN, giảm trừ khác |
| AO, AT | Thu nhập chịu thuế, thu nhập tính thuế |
| AV | Thực nhận |
| BN | Tổng số tiền ghi nhận đã chuyển |
| BO | Thông báo và trạng thái đối soát |

Nhiều cột kiểm tra chỉ xuất hiện khi bấm **Hiện cột đối soát**. Các cột lễ theo ngày cụ thể trên mẫu không có nghĩa code tự tách từng khoản đó: tiền lễ hiện được tính chung ở AJ.

## 10. Những dòng chưa đưa vào tổng cộng MS06

Dòng có dấu `*` là dòng cần đối soát hoặc gặp lỗi. Số tính được vẫn có thể hiển thị trên dòng, nhưng các tổng lương/chi phí không cộng dòng đó. Riêng BN vẫn cộng số tiền đã chuyển của các dòng có dữ liệu.

Các trường hợp gồm: chưa có đi lương, thiếu chấm công, chưa xác định đối tác, thiếu hợp đồng/loại hợp đồng, thiếu công thức KPI cho nhánh không phải part-time, công thức lỗi, thiếu quy đổi két, TF chưa có dữ liệu đội và Moving dùng điểm tác phong mặc định.

MS06 hiện lập cho HABECO, theo tháng/năm và bộ lọc khu vực/vị trí đã chọn. Sau khi xác định nhóm nhân viên, chương trình đọc chấm công và chỉ tiêu theo nhân viên trong tháng như phiếu cá nhân, không lọc thêm đối tác ở các đầu vào đó.

## 11. Cách tra chính sách của một vị trí cụ thể

1. Xác định đúng kỳ lương và mã nhân viên.
2. Kiểm tra hợp đồng được chọn, mã vị trí, khu vực, đối tác và nhóm phí sinh hoạt.
3. Tìm bảng lương cùng dòng `mucluong` được chọn cho vị trí đó.
4. Đọc `luongcoban`, `hesoluong`, `kpi`, `hotroluong`, `letet`, `sinhnhat`, `bhxh`, `congdoan`, `tntt`, `thuetncn`.
5. Đọc các dòng `phucap` và thuộc tính tương ứng trong `loaiphucap`.
6. Đối chiếu công, phép/lễ, chỉ tiêu, sản lượng quy đổi, người phụ thuộc và các lần `diluong`.
7. So sánh từng khoản thu/khấu trừ trước khi so tổng thực nhận; xem BO nếu dòng MS06 có dấu `*`.

Khi thay đổi công thức hoặc cấu hình chính sách, cần cập nhật tài liệu này và chạy lại kiểm thử đối chiếu giữa phiếu cá nhân và MS06.
