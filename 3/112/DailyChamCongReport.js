var DailyChamCongReport = {

    url: "",

    loaiNgayCong: ["N", "KL", "KLO", "NL", "E", "S"],

    // Một nhân viên một ngày tối đa bao nhiêu công (cộng dồn các lần Check IN/OUT và các điểm bán)
    maxCongNgay: 1,

    // Index trong mảng sum: 0=thực tế, 1=giảm trừ, 2=tổng, 3.. = loại ngày công
    // map mã → index trong sum (giống code 2: KL:3, KLO:4, N:5, NL:6, S:7, E:8)
    lookupCol: {
        "KL": 3,
        "KLO": 4,
        "N": 5,
        "NL": 6,
        "S": 7,
        "E": 8
    },

    holidays: ["01-01", "04-30", "05-01", "09-02"],

    widthFixed: [30, 80, 75, 110, 110, 50, 65, 140, 65, 160, 100, 80],
    widthDay: 44,
    widthTotal: [70, 70, 80],
    widthLoai: 38,
    widthGhiChu: 160,

    run: function () {
        var now = new Date();
        var userTag = String(n$.user.tag || "").trim();
        var isAdmin = userTag.toLowerCase() === "admin";
        DailyChamCongReport.url = NUT.services[3].url; 

        NUT.w2popup.open({
            title: "📜 Daily Report - Bảng chấm công",
            modal: true,
            width: 380,
            height: 250,

            body:
                "<table style='margin:auto'>" +
                "<tr>" +
                    "<td>Năm</td>" +
                    "<td><input id='num_Year' type='number' style='width:75px' value='" + now.getFullYear() + "'></td>" +
                    "<td>Tháng</td>" +
                    "<td><input id='num_Month' type='number' min='1' max='12' style='width:55px' value='" + (now.getMonth() + 1) + "'></td>" +
                "</tr>" +
                (!isAdmin ? "" :
                "<tr>" +
                    "<td>Khu vực</td>" +
                    "<td colspan='3'>" +
                        NUT.outerCboHTML(NUT.domains[1201].items, "cbo_ThiTruong") +
                    "</td>" +
                "</tr>" +
                "<tr>" +
                    "<td>Vị trí</td>" +
                    "<td colspan='3'>" +
                        "<select id='cbo_ViTri' name='cbo_ViTri'>" +
                            "<option value='' selected>-- Tất cả --</option>" +
                            "<option value='BA'>BA</option>" +
                            "<option value='BA_PT'>BA_PartTime</option>" +
                            "<option value='TL'>TL</option>" +
                            "<option value='TF'>TF</option>" +
                            "<option value='PG_Moving'>PG Moving</option>" +
                            "<option value='NVTT'>NVTT</option>" +
                        "</select>" +
                    "</td>" +
                "</tr>"
                ) +
             
                "</table>",

            buttons:
                "<button class='w2ui-btn' onclick='NUT.w2popup.close()'>Đóng</button>" +
                "<button class='w2ui-btn' onclick='DailyChamCongReport.runReport()'>✔️ Xuất báo cáo</button>"
        });
    },

    // ================= LẤY DỮ LIỆU =================
    runReport: function () {
        var nam = Number(document.getElementById("num_Year").value);
        var thang = Number(document.getElementById("num_Month").value);

        if (!Number.isInteger(nam) || nam < 1 || nam > 9999 || !Number.isInteger(thang) || thang < 1 || thang > 12) {
            NUT.notify("Nhập năm và tháng hợp lệ!", "yellow");
            return;
        }

        var userTag = String(n$.user.tag || "").trim();
        var isAdmin = userTag.toLowerCase() === "admin";
        var employeeTag = isAdmin ? "" : userTag;
        var cbo = isAdmin ? document.getElementById("cbo_ThiTruong") : null;
        var thiTruong = cbo ? String(cbo.value).trim() : "";
        var thiTruongText = "";
        if (cbo && cbo.options && cbo.selectedIndex >= 0 && thiTruong) {
            thiTruongText = cbo.options[cbo.selectedIndex].text;
        }

        var viTri = isAdmin ? document.getElementById("cbo_ViTri").value : "";
       // var dungDuLieuHieuChinh = document.getElementById("chk_Edit").checked ? 1 : 0;
        var date = nam + "-" + String(thang).padStart(2, "0") + "-15";

        // 1. Lookup TL / TF / GDCN
        NUT.ds.select({
            url: DailyChamCongReport.url + "data/chucvuhabeco",
            where: [
                ["machucvu", "in", "TF','TL','GDCN"],
                ["or", ["ngaybatdau", "is", null], ["ngaybatdau", "<=", date]],
                ["or", ["ngayketthuc", "is", null], ["ngayketthuc", ">=", date]]
            ],
            limit: 10000
        }, function (res2) {
            if (!res2.success) {
                NUT.notify("Không lấy được dữ liệu chức vụ!", "yellow");
                return;
            }

            var lookupTL = {};
            var lookupTF = {};
            var gdcn = "";

            (res2.result || []).forEach(function (cv) {
                if (cv.machucvu === "TL") lookupTL[cv.makhuvuc] = cv.hoten;
                else if (cv.machucvu === "TF") lookupTF[cv.makhuvuc] = cv.hoten;
                else if (cv.machucvu === "GDCN") gdcn = cv.hoten;
            });

            // 2. Filter giống code 2
            var where = [
                ["nam", "=", nam],
                ["thang", "=", thang]
               // ["madoitac", "=", "HABECO"],
                //["dulieu", "=", dungDuLieuHieuChinh]
            ];

            // Lọc thị trường trên dữ liệu trả về, giống DailyCheckInoutReport.
            // Lọc vị trí

            if (!isAdmin) where.push(["manhanvien", "=", employeeTag]);

            if (viTri === "BA") {
                where.push(["vitrilv", "=", "BA"]);
            }

            else if (viTri) {
                where.push(["vitrilv", "like", viTri + "*"]);   // "BA_" → BA_PartTime...
            }

            NUT.ds.select({
                url: DailyChamCongReport.url + "data/chamcong_v",
                where: where,
                orderby: "sttkv,stt,manhanvien,madiemban,ngay,lan",
                limit: 20000
            }, function (res) {
                if (!res.success) {
                    NUT.notify("Không đọc được dữ liệu chamcong_v.", "red");
                    return;
                }
                var data = res.result || [];
                if (!isAdmin) data = data.filter(function (rec) { return rec.manhanvien === employeeTag; });
                if ((res.result || []).length >= 20000) {
                    NUT.notify("Dữ liệu tháng chạm giới hạn 20000 dòng. Hãy chọn thêm vị trí để tránh xuất thiếu dữ liệu.", "red");
                    return;
                }
                if (thiTruong) {
                    data = data.filter(function (rec) {
                        return String(rec.vung == null ? "" : rec.vung).trim() === thiTruong;
                    });
                }
                if (!data.length) {
                    NUT.notify("Không có dữ liệu báo cáo!", "yellow");
                    return;
                }

                DailyChamCongReport.renderReport( //1204
                    data,
                    nam,
                    thang,
                    thiTruong,
                    thiTruongText,
                    lookupTL,
                    lookupTF,
                    gdcn
                );
            });
        });
    },

    // ================= VẼ BÁO CÁO =================
    renderReport: function (
        data,
        nam,
        thang,
        thiTruong,
        thiTruongText,
        lookupTL,
        lookupTF,
        gdcn
    ) {
        var self = DailyChamCongReport;

        var win = window.open(
            "site/" + n$.user.siteid + "/" +
            n$.app.appid + "/DailyChamCongReport.html"
        );

        if (!win) {
            NUT.notify("Trình duyệt đã chặn cửa sổ báo cáo!", "yellow");
            return;
        }

        win.onload = function () {
            var editor = {
                active: false,
                saving: false,
                records: data,
                cells: []
            };

            data.forEach(function (rec) {
                rec._baseCong = Number(rec.cong) || 0;
                rec._editCong = rec._baseCong;
                rec._editDirty = false;
            });

            function docById(id) {
                return win.document.getElementById(id);
            }

            function isLeave(rec) {
                var code = String(rec.chamcong == null ? "" : rec.chamcong).trim().toUpperCase();
                return self.lookupCol[code] != null;
            }

            function changedRecords() {
                return data.filter(function (rec) {
                    return !isLeave(rec) && rec._editDirty;
                });
            }

            function setEditMessage(text, bad) {
                var box = docById("dailyEditMessage");
                if (!box) return;
                box.textContent = text || "";
                box.style.color = bad ? "#b91c1c" : "#166534";
                box.hidden = !text;
            }

            function setEditorButtons() {
                var edit = docById("dailyEdit");
                var save = docById("dailySave");
                var cancel = docById("dailyCancel");
                if (!edit || !save || !cancel) return;
                edit.hidden = editor.active;
                save.hidden = !editor.active;
                cancel.hidden = !editor.active;
                save.disabled = editor.saving;
                cancel.disabled = editor.saving;
            }

            function validCong(value) {
                return value === null || value === 0 || value === 0.5 || value === 1;
            }

            function parseCongInput(input) {
                var text = String(input.value == null ? "" : input.value).trim();
                if (!text) return null;
                var value = Number(text);
                return isFinite(value) ? value : NaN;
            }

            function openCongEditor(records) {
                if (!editor.active || !records.length) return;
                var editable = records.filter(function (rec) { return !isLeave(rec); });
                if (!editable.length) {
                    setEditMessage("Ngày này là mã nghỉ, không chỉnh công tại đây.", true);
                    return;
                }

                var old = docById("dailyCongEditor");
                if (old) old.remove();

                var overlay = win.document.createElement("div");
                overlay.id = "dailyCongEditor";
                overlay.style.cssText = "position:fixed;inset:0;z-index:20;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;padding:16px";

                var box = win.document.createElement("div");
                box.style.cssText = "width:min(620px,100%);max-height:90vh;overflow:auto;background:#fff;border:1px solid #999;padding:14px;box-shadow:0 6px 24px rgba(0,0,0,.25)";
                box.innerHTML = "<h3 style='margin:0 0 10px'>Chỉnh công</h3>" +
                    "<p style='margin:0 0 10px;color:#555'>Giá trị hợp lệ: 0, 0.5 hoặc 1 công.</p>" +
                    "<table style='width:100%;border-collapse:collapse'>" +
                    "<thead><tr><th style='text-align:left'>Ngày / lần</th><th>Giờ vào</th><th>Giờ về</th><th>Công</th></tr></thead>" +
                    "<tbody></tbody></table>" +
                    "<div class='daily-detail-error' style='color:#b91c1c;min-height:20px;margin-top:8px'></div>" +
                    "<div style='display:flex;justify-content:flex-end;gap:8px;margin-top:10px'>" +
                    "<button type='button' data-action='cancel'>Hủy</button>" +
                    "<button type='button' data-action='ok'>Áp dụng</button></div>";
                overlay.appendChild(box);
                win.document.body.appendChild(overlay);

                var tbody = box.querySelector("tbody");
                editable.forEach(function (rec) {
                    var tr = win.document.createElement("tr");
                    tr.innerHTML = "<td>" + rec.ngay + " / " + (rec.lan || "") + "</td>" +
                        "<td>" + (rec.thoigianden || "") + "</td>" +
                        "<td>" + (rec.thoigianve || "") + "</td>" +
                        "<td><input type='number' min='0' max='1' step='0.5' value='" +
                        String(rec._editCong) + "' style='width:80px;box-sizing:border-box'></td>";
                    tbody.appendChild(tr);
                    tr.querySelector("input").addEventListener("input", function (event) {
                        var value = parseCongInput(event.target);
                        event.target.style.borderColor = validCong(value) ? "" : "#dc2626";
                    });
                });

                box.querySelector("[data-action=cancel]").onclick = function () {
                    overlay.remove();
                };
                box.querySelector("[data-action=ok]").onclick = function () {
                    var values = [];
                    var invalid = false;
                    Array.prototype.forEach.call(tbody.querySelectorAll("input"), function (input, index) {
                        var value = parseCongInput(input);
                        if (!validCong(value)) {
                            invalid = true;
                            input.style.borderColor = "#dc2626";
                            return;
                        }
                        values.push({ rec: editable[index], value: value });
                    });
                    if (invalid) {
                        box.querySelector(".daily-detail-error").textContent = "Công phải là 0, 0.5 hoặc 1.";
                        return;
                    }
                    values.forEach(function (item) {
                        item.rec._editCong = item.value;
                        item.rec._editDirty = true;
                        item.rec.cong = item.value == null ? 0 : item.value;
                    });
                    overlay.remove();
                    setEditMessage("", false);
                    draw();
                };
            }

            function bindEditorCells() {
                if (!editor.active) return;
                editor.cells.forEach(function (item) {
                    item.cell.style.cursor = "pointer";
                    item.cell.title = "Bấm để chỉnh công";
                    item.cell.onclick = function () {
                        openCongEditor(item.records);
                    };
                });
            }

            function ensureEditorControls(doc) {
                var toolbar = doc.querySelector(".toolbar");
                if (!toolbar || doc.getElementById("dailyEdit")) return;
                toolbar.insertAdjacentHTML("beforeend",
                    "<button id='dailyEdit' type='button' class='export-button'>Chỉnh sửa</button>" +
                    "<button id='dailySave' type='button' class='export-button' hidden>Lưu</button>" +
                    "<button id='dailyCancel' type='button' class='export-button' hidden>Hủy</button>" +
                    "<span id='dailyEditMessage' hidden style='margin-left:8px;font-size:12px'></span>");
                doc.getElementById("dailyEdit").onclick = function () {
                    editor.active = true;
                    setEditMessage("", false);
                    draw();
                };
                doc.getElementById("dailyCancel").onclick = function () {
                    data.forEach(function (rec) {
                        rec._editCong = rec._baseCong;
                        rec.cong = rec._baseCong;
                        rec._editDirty = false;
                    });
                    editor.active = false;
                    setEditMessage("", false);
                    draw();
                };
                doc.getElementById("dailySave").onclick = saveChanges;
            }

            function updateCong(rec) {
                return new Promise(function (resolve, reject) {
                    if (rec.idchamcong === null || rec.idchamcong === undefined || rec.idchamcong === "") {
                        reject(new Error("Bản ghi chấm công không có id, không thể lưu công điều chỉnh."));
                        return;
                    }
                    NUT.ds.update({
                        url: DailyChamCongReport.url + "data/chamcong",
                        where: ["idchamcong", "=", rec.idchamcong],
                        data: { cong_dieuchinh: rec._editCong == null ? null : rec._editCong }
                    }, function (res) {
                        if (!res || !res.success) {
                            reject(new Error(res && res.result || "Không cập nhật được công điều chỉnh."));
                            return;
                        }
                        resolve(res);
                    });
                });
            }

            function readEffectiveCong(rec) {
                return new Promise(function (resolve, reject) {
                    NUT.ds.select({
                        url: DailyChamCongReport.url + "data/chamcong_v",
                        select: "cong",
                        where: ["idchamcong", "=", rec.idchamcong],
                        limit: 1
                    }, function (res) {
                        if (!res || !res.success || !res.result || !res.result.length) {
                            reject(new Error("Không đọc lại được công sau khi cập nhật."));
                            return;
                        }
                        resolve(Number(res.result[0].cong) || 0);
                    });
                });
            }

            function saveChanges() {
                if (editor.saving) return;
                var changes = changedRecords();
                if (!changes.length) {
                    editor.active = false;
                    setEditMessage("", false);
                    draw();
                    return;
                }

                editor.saving = true;
                setEditorButtons();
                Promise.all(changes.map(function (rec) {
                    return updateCong(rec).then(function () {
                        return readEffectiveCong(rec).then(function (value) {
                            rec._baseCong = value;
                            rec._editCong = value;
                            rec.cong = value;
                            rec._editDirty = false;
                        });
                    });
                })).then(function () {
                    editor.active = false;
                    editor.saving = false;
                    setEditMessage("", false);
                    draw();
                    NUT.notify("Đã lưu công điều chỉnh.", "lime");
                }).catch(function (error) {
                    editor.saving = false;
                    setEditorButtons();
                    setEditMessage(error.message, true);
                    NUT.notify(error.message, "red");
                });
            }

            var draw = function () {
                editor.cells = [];
            var doc = win.document;
            ensureEditorControls(doc);
            setEditorButtons();
            var table = doc.getElementById("tblReport");
            var head = doc.getElementById("tblHead");
            var body = doc.getElementById("tblData");

            if (!table || !head || !body) {
                NUT.notify("Thiếu cấu trúc bảng báo cáo!", "yellow");
                return;
            }

            var soNgay = new Date(nam, thang, 0).getDate();
            var loaiList = self.loaiNgayCong;

            // Label
            var el;
            el = doc.getElementById("labGDCN");
            if (el) el.textContent = gdcn || "";

            el = doc.getElementById("labThangNam");
            if (el) el.textContent = String(thang).padStart(2, "0") + "/" + nam;

            el = doc.getElementById("labThiTruong");
            if (el) {
                el.textContent = n$.user.orgs
                    ? (n$.user.kvhcnames || "")
                    : (thiTruongText || thiTruong || "Tất cả");
            }

            el = doc.getElementById("labNgayBaoCao");
            if (el) el.textContent = "Ngày báo cáo: " + new Date().toLocaleString("vi-VN");

            function hasValue(v) {
                return v !== null && v !== undefined && v !== "";
            }

            function num(v) {
                var n = Number(v);
                return isNaN(n) ? 0 : n;
            }

            function formatNumber(n) {
                if (n === 0) return "0";
                return String(Number(n.toFixed(2)));
            }

            function pad2(n) {
                return String(n).padStart(2, "0");
            }

            function dayClass(d) {
                var mmdd = pad2(thang) + "-" + pad2(d);
                var full = nam + "-" + mmdd;
                if (self.holidays.indexOf(mmdd) >= 0 || self.holidays.indexOf(full) >= 0) {
                    return "hol";
                }
                return new Date(nam, thang - 1, d).getDay() === 0 ? "sun" : "";
            }

            /* ========== LÀM SẠCH DỮ LIỆU ==========
               1) View JOIN TL/TF nên một bản ghi chấm công có thể xuất hiện 2 lần → bỏ trùng theo idchamcong
                  (nếu không, công 0.5 bị cộng thành 1 và mã nghỉ bị đếm đôi).
               2) Bản mới không còn ca thẳng/gãy, một ngày có thể Check IN/OUT nhiều lần và ở nhiều điểm bán:
                  mỗi nhân viên mỗi ngày chỉ được tối đa maxCongNgay công. Các lần được xét theo giờ vào,
                  lần nào đến trước thì được công trước, phần vượt mức không tính.
            */
            var seenId = Object.create(null);
            data = data.filter(function (r) {
                if (!hasValue(r.idchamcong)) return true;
                var id = String(r.idchamcong);
                if (seenId[id]) return false;
                seenId[id] = true;
                return true;
            });

            var congOf = new Map();   // idchamcong → công được tính
            (function () {
                var byDay = Object.create(null);
                data.forEach(function (r) {
                    if (!(Number(r.ngay) >= 1 && Number(r.ngay) <= soNgay)) return;
                    var k = String(r.manhanvien) + "|" + String(r.ngay);
                    (byDay[k] || (byDay[k] = [])).push(r);
                });
                Object.keys(byDay).forEach(function (k) {
                    var left = self.maxCongNgay;
                    byDay[k].sort(function (a, b) {
                        return (new Date(a.thoigianden) - new Date(b.thoigianden)) || (num(a.lan) - num(b.lan));
                    }).forEach(function (r) {
                        var take = Math.max(0, Math.min(num(r.cong), left));
                        left -= take;
                        congOf.set(r, take);
                    });
                });
            })();

            /* ========== COLGROUP ========== */
            var widths = self.widthFixed.slice();
            for (var d = 0; d < soNgay; d++) widths.push(self.widthDay);
            widths = widths.concat(self.widthTotal);
            loaiList.forEach(function () { widths.push(self.widthLoai); });
            widths.push(self.widthGhiChu);

            var oldCg = table.querySelector("colgroup");
            if (oldCg) oldCg.remove();

            var cg = doc.createElement("colgroup");
            widths.forEach(function (w) {
                var col = doc.createElement("col");
                col.style.width = w + "px";
                cg.appendChild(col);
            });
            table.insertBefore(cg, table.firstChild);
            table.style.width = widths.reduce(function (total, width) {
                return total + width;
            }, 0) + "px";

            /* ========== HEADER ========== */
            var fixedBefore = [
                "STT",
                "Mã Điểm bán (DMS)",
                "Khu vực",
                "TL/TF",
                "Họ và tên NVTT",
                "Mã nhân viên",
                "Loại hình Điểm bán"
            ];
            var addressCols = [
                "Tên Nhà hàng",
                "Số nhà",
                "Đường (tổ, xóm, ...)",
                "Xã/ Phường",
                "Tỉnh/ Thành (cũ)"
            ];

            head.innerHTML = "";
            var tr1 = doc.createElement("tr");
            var tr2 = doc.createElement("tr");

            function addTh(tr, text, rowSpan, colSpan, cls) {
                var th = doc.createElement("th");
                th.textContent = text;
                if (rowSpan) th.rowSpan = rowSpan;
                if (colSpan) th.colSpan = colSpan;
                if (cls) th.className = cls;
                tr.appendChild(th);
            }

            fixedBefore.forEach(function (label) {
                addTh(tr1, label, 2, 1);
            });

            addTh(tr1, "Địa chỉ làm việc của NVTT", 1, addressCols.length);
            addressCols.forEach(function (label) {
                addTh(tr2, label, 1, 1);
            });

            addTh(tr1, "", 1, soNgay);
            for (var d = 1; d <= soNgay; d++) {
                addTh(tr2, pad2(d), 1, 1, dayClass(d));
            }

            addTh(tr1, "Ngày công thực tế", 2, 1);
            addTh(tr1, "Ngày công giảm trừ", 2, 1);
            addTh(tr1, "Tổng Ngày công", 2, 1, "tong");

            addTh(tr1, "Loại Ngày công", 1, loaiList.length);
            loaiList.forEach(function (code) {
                addTh(tr2, code, 1, 1);
            });

            addTh(tr1, "Ghi chú", 2, 1);

            head.appendChild(tr1);
            head.appendChild(tr2);
            body.innerHTML = "";

            /* ========== XỬ LÝ TUẦN TỰ  ========== */
            var oldMaNhanVien = null;
            var oldMaDiemBan = null;
            var oldNgay = null;
            var row = null;
            var dayCells = null;   // day → td
            var stt = 0;
            var dayCong = null;    // day → công của dòng này trong ngày
            var dayLeave = null;   // day → mã nghỉ ưu tiên hiển thị hơn công
            var leaveSeen = null;  // day|mã nghỉ đã đếm
            var sum = [0, 0, 0, 0, 0, 0, 0, 0, 0]; // [thucte, giamtru, tong, KL, KLO, N, NL, S, E]
            var total = [];        // tổng theo từng ngày (index = ngày)
            for (var t = 0; t <= soNgay; t++) total[t] = 0;
            var grandTotal = [0, 0, 0, 0, 0, 0, 0, 0, 0];
            var notes = [];

            function finishRow() {
                if (!row) return;
                // Ghi các cột tổng của dòng
                // Cột sau ngày: thucTe, giamTru, tong, rồi các loại, rồi ghi chú
                var base = 12 + soNgay; // 12 cột cố định + soNgay cột ngày
                row.cells[base].textContent = formatNumber(sum[0]);       // thực tế
                row.cells[base + 1].textContent = sum[1] ? formatNumber(sum[1]) : ""; // giảm trừ
                row.cells[base + 2].textContent = formatNumber(sum[2]);   // tổng
                row.cells[base + 2].className = "tong";

                // Loại ngày công theo thứ tự loaiList
                // sum index: KL=3, KLO=4, N=5, NL=6, S=7, E=8
                // loaiList = ["N","KL","KLO","NL","E","S"]
                var mapLoaiToSum = { "N": 5, "KL": 3, "KLO": 4, "NL": 6, "E": 8, "S": 7 };
                for (var li = 0; li < loaiList.length; li++) {
                    var idx = mapLoaiToSum[loaiList[li]];
                    var val = idx != null ? sum[idx] : 0;
                    row.cells[base + 3 + li].textContent = val > 0 ? val : "";
                }

                row.cells[base + 3 + loaiList.length].textContent = notes.join("; ");

                // Cộng vào grandTotal
                for (var j = 0; j < sum.length; j++) {
                    grandTotal[j] += sum[j];
                }
                Object.keys(dayCells || {}).forEach(function (day) {
                    if (dayCells[day]._dailyRecords.length) {
                        editor.cells.push({
                            cell: dayCells[day],
                            records: dayCells[day]._dailyRecords
                        });
                    }
                });
            }

            function createRow(rec) {
                finishRow();

                row = doc.createElement("tr" );
                row.setAttribute("data-report-province", rec.tenthitruong || rec.thitruong || "" );
                row.setAttribute("data-province-columns", "12" );
                body.appendChild(row);
                dayCells = Object.create(null);
                stt++;
                oldNgay = null;
                dayCong = Object.create(null);
                dayLeave = Object.create(null);
                leaveSeen = Object.create(null);
                sum = [0, 0, 0, 0, 0, 0, 0, 0, 0];
                notes = [];

                var tlTf = lookupTF[rec.makhuvuc] || lookupTL[rec.makhuvuc] || "";

                function addCell(value, cls, align) {
                    var td = doc.createElement("td");
                    td.textContent = value === null || value === undefined ? "" : String(value);
                    if (cls) td.className = cls;
                    if (align) td.style.textAlign = align;
                    row.appendChild(td);
                    return td;
                }

                addCell(stt, "", "center");
                addCell(rec.dms || rec.madiemban || "");
                addCell(rec.thitruong || "");
                addCell(tlTf);
                addCell(rec.hoten || rec.hotenNVTT || "");
                addCell(rec.sohoso || rec.manhanvien || "", "", "center");
                addCell(rec.loaihinh || "");
                addCell(rec.tendiemban || "");
                addCell(rec.sonha || "");
                addCell(rec.duong || "");
                addCell(rec.huyen || "");
                addCell(rec.tenthitruong || "");

                // Ô từng ngày
                for (var d = 1; d <= soNgay; d++) {
                    var td = addCell("", dayClass(d), "center");
                    td._dailyRecords = [];
                    dayCells[d] = td;
                }

                // Ô tổng: thucTe, giamTru, tong
                addCell("0", "", "center");
                addCell("", "", "center");
                addCell("0", "tong", "center");

                // Ô loại ngày công
                for (var li = 0; li < loaiList.length; li++) {
                    addCell("", "", "center");
                }

                // Ghi chú
                addCell("", "left");

                oldMaNhanVien = rec.manhanvien;
                oldMaDiemBan = rec.madiemban;
            }

            // Duyệt tuần tự 
            for (var i = 0; i < data.length; i++) {
                var rec = data[i];

                if (rec.manhanvien != oldMaNhanVien || rec.madiemban != oldMaDiemBan) {
                    createRow(rec);
                }

                // Ghi chú
                if (hasValue(rec.ghichu)) {
                    var note = String(rec.ghichu).trim();
                    if (note && notes.indexOf(note) < 0) notes.push(note);
                }

                var day = Number(rec.ngay);
                if (!day || day < 1 || day > soNgay) continue;
                dayCells[day]._dailyRecords.push(rec);

                // Công của lần chấm công này (đã bỏ trùng và giới hạn tối đa mỗi ngày)
                var cong = congOf.get(rec) || 0;

                if (cong > 0) {
                    dayCong[day] = (dayCong[day] || 0) + cong;

                    if (!dayLeave[day]) dayCells[day].textContent = formatNumber(dayCong[day]);

                    sum[0] += cong;
                    sum[2] += cong;
                    total[day] += cong;
                }

                // --- Mã ngày công hợp lệ (báo nghỉ) → ghi đè ô ngày + đếm loại ---
                // Giá trị số trong chamcong (0, 0.5, 1) là dữ liệu công cũ/nguồn,
                // không phải mã hiển thị; công thực tế đã lấy từ rec.cong ở trên.
                var code = String(rec.chamcong == null ? "" : rec.chamcong).trim().toUpperCase();
                if (self.lookupCol[code] != null) {
                    dayLeave[day] = code;
                    dayCells[day].textContent = code;

                    var colIdx = self.lookupCol[code];
                    if (colIdx != null && !leaveSeen[day + "|" + code]) {
                        leaveSeen[day + "|" + code] = true;
                        sum[colIdx]++;
                    }
                }
            }

            // Dòng cuối
            finishRow();

            /* ========== DÒNG TỔNG CỘNG ========== */
            var totalRow = doc.createElement("tr");
            totalRow.className = "total-row";

            function addTotal(value, cls, colSpan) {
                var td = doc.createElement("td");
                td.textContent = value === null || value === undefined ? "" : String(value);
                if (cls) td.className = cls;
                if (colSpan) td.colSpan = colSpan;
                if (!colSpan) td.style.textAlign = "center";
                totalRow.appendChild(td);
            }

            addTotal("Tổng cộng:", "", 12);

            for (var dd = 1; dd <= soNgay; dd++) {
                addTotal(formatNumber(total[dd] || 0));
            }

            addTotal(formatNumber(grandTotal[0]));
            addTotal(grandTotal[1] ? formatNumber(grandTotal[1]) : "");
            addTotal(formatNumber(grandTotal[2]), "tong");

            // Loại theo thứ tự loaiList
            var mapLoaiToSum = { "N": 5, "KL": 3, "KLO": 4, "NL": 6, "E": 8, "S": 7 };
            loaiList.forEach(function (code) {
                var idx = mapLoaiToSum[code];
                addTotal(idx != null && grandTotal[idx] ? grandTotal[idx] : 0);
            });

            addTotal(""); // ghi chú

            body.appendChild(totalRow);
            bindEditorCells();
            };
            draw();
        };
    }
};
