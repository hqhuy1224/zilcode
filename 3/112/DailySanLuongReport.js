var DailySanLuongReport = {
    url: "",
    serviceIndex: 3,
    domainThiTruong: 1201,

    products: [
        { key: "keg",       label: "Keg 1L", td: false },
        { key: "bold",      label: "Bold chai", td: false },
        { key: "light",     label: "Light chai", td: false },
        { key: "boldl",     label: "Bold lon", td: false },
        { key: "lightl",    label: "Light lon", td: false },
        { key: "trucbachl", label: "Trúc Bạch lon + chai", td: false },
        { key: "hanoiprel", label: "Pre lon sleek", td: false },
        { key: "hanoipre",  label: "Pre chai", td: false }
    ],

    ctCols: [
        { key: "keg",       label: "Keg 1L" },
        { key: "bold",      label: "Bold" },
        { key: "light",     label: "Light" },
        { key: "trucbach",  label: "Trúc Bạch lon + chai" },
        { key: "hanoiprel", label: "Pre lon sleek" },
        { key: "hanoipre",  label: "Pre chai" }
    ],

    maSanPhamCT: {
        KEG: "keg",
        KEG1L: "keg",
        BOLD: "bold",
        BOLDL: "boldl",
        LIGHT: "light",
        LIGHTL: "lightl",
        TRUCBACH: "trucbachl",
        TRUCBACHL: "trucbachl",
        HANOIPRE: "hanoipre",
        HANOIPREL: "hanoiprel"
    },

    ctMerge: {
        boldl: "bold",
        lightl: "light",
        trucbachl: "trucbach"
    },

    unmapped: {},
    widthFixed: [
        30, 80, 75, 110, 110, 60,
        65, 140, 55, 160, 90, 70
    ],

    // Giữ vị trí các ngày như bản hiện tại.
    summaryFirst: false,
    widthSP: 42,
    widthSum: 46,
    widthCT: 58,

    // Accept database flags and the "x" marker used in target spreadsheets.
    isFocus: function (value) {
        return /^(1|true|x)$/i.test(String(value == null ? "" : value).trim());
    },
    productKey: function (masanpham) {
        var self = DailySanLuongReport;

        var s = String(
            masanpham == null ? "" : masanpham
        ).trim();

        if (!s) return "";

        var up = s.toUpperCase();

        if (self.maSanPhamCT[up]) {
            var k = self.maSanPhamCT[up];

            for (var i = 0; i < self.products.length; i++) {
                if (self.products[i].key === k) {
                    return k;
                }
            }
        }

        var low = s.toLowerCase();

        for (var j = 0; j < self.products.length; j++) {
            if (self.products[j].key === low) {
                return low;
            }
        }

        self.unmapped[up] = true;

        // if (window.console) {
        //     console.warn(
        //         "[DailySanLuongReport] " +
        //         "Mã SP không có cột sản lượng ngày: " + s
        //     );
        // }

        return "";
    },

    ctKey: function (masanpham) {
        var self = DailySanLuongReport;

        var s = String(
            masanpham == null ? "" : masanpham
        ).trim();

        if (!s) return "";

        var k = self.maSanPhamCT[s.toUpperCase()] ||
            s.toLowerCase();

        if (self.ctMerge[k]) {
            k = self.ctMerge[k];
        }

        for (var i = 0; i < self.ctCols.length; i++) {
            if (self.ctCols[i].key === k) {
                return k;
            }
        }

        self.unmapped[s.toUpperCase()] = true;

        if (window.console) {
            console.warn(
                "[DailySanLuongReport] " +
                "Mã SP chưa map (chỉ tiêu): " + s
            );
        }

        return "";
    },

    run: function () {
        var now = new Date();
        var self = DailySanLuongReport;

        self.url = NUT.services[self.serviceIndex].url;

        NUT.w2popup.open({
            title: "📜 <i>Daily Sản lượng Report</i>",
            modal: true,
            width: 380,
            height: 250,

            body:
                "<table style='margin:auto'>" +
                "<tr>" +
                    "<td>Năm</td>" +
                    "<td><input id='num_Year' type='number' " +
                    "style='width:75px' value='" +
                    now.getFullYear() + "'></td>" +
                    "<td>Tháng</td>" +
                    "<td><input id='num_Month' type='number' " +
                    "min='1' max='12' style='width:55px' value='" +
                    (now.getMonth() + 1) + "'></td>" +
                "</tr>" +

                (n$.user.tag ? "" :
                "<tr>" +
                    "<td>Khu vực</td>" +
                    "<td colspan='3'>" +
                    NUT.outerCboHTML(
                        NUT.domains[self.domainThiTruong].items,
                        "cbo_ThiTruong"
                    ) +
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
                "<button class='w2ui-btn' " +
                "onclick='NUT.w2popup.close()'>" +
                    "⛌ Close" +
                "</button>" +
                "<button class='w2ui-btn' " +
                "onclick='DailySanLuongReport.runReport()'>" +
                    "✔️ Xuất báo cáo" +
                "</button>"
        });
    },

    toCases: function (code, quantity) {
        if (!quantity) return 0;
        code = String(code || "").trim().toUpperCase();
        var ket = (DailySanLuongReport.ketByCode || {})[code];
        if (!(Number.isFinite(ket) && ket > 0)) {
            throw new Error("Sản phẩm " + code + " chưa có quy cách sanpham.ket hợp lệ. Dừng xuất để tránh sai số lượng két/thùng.");
        }
        return quantity / ket;
    },

    salesSourceKey: function (id, code) {
        return String(id) + "\u0001" + String(code || "").trim().toUpperCase();
    },

    rebuildRecordSales: function (rec) {
        var self = DailySanLuongReport;
        var units = Object.create(null);
        var cases = Object.create(null);
        var exact = Object.create(null);

        self.products.forEach(function (p) {
            rec[p.key] = 0;
            cases[p.key] = 0;
        });

        Object.keys(rec._dailySales || {}).forEach(function (code) {
            var source = rec._dailySales[code];
            var sold = Math.max(0, Number(source.sold) || 0);
            var key = self.productKey(code);

            if (!key) return;

            exact[code] = sold;
            units[key] = (units[key] || 0) + sold;
            cases[key] += self.toCases(code, sold);
        });

        Object.keys(units).forEach(function (key) {
            rec[key] = units[key];
        });
        rec.soldExact = exact;
        rec.soldCases = cases;
    },

    attachSoldQty: function (records, callback) {
        var self = DailySanLuongReport;
        NUT.ds.select({ url: self.url + "data/sanpham", select: "masanpham,ket", limit: 5000 }, function (res) {
            if (!res || !res.success || (res.result || []).length >= 5000) {
                NUT.alert("Không đọc đủ danh mục quy cách sản phẩm. Dừng xuất báo cáo.", "red");
                return;
            }
            self.ketByCode = Object.create(null);
            (res.result || []).forEach(function (p) {
                var code = String(p.masanpham || "").trim().toUpperCase();
                var ket = Number(p.ket);
                if (code && Number.isFinite(ket) && ket > 0) self.ketByCode[code] = ket;
            });
            self.attachSoldQtyData(records, callback);
        });
    },

    attachSoldQtyData: function (records, callback) {
        var self = DailySanLuongReport;
        var ids = [];
        var seen = Object.create(null);

        records.forEach(function (r) {
            var id = r.idchamcong;

            if (id == null || seen[id]) return;

            seen[id] = true;
            ids.push(id);
        });
        if (!ids.length) {
            records.forEach(function (rec) {
                rec.soldCases = Object.create(null);
                rec.soldExact = Object.create(null);
                rec._dailySales = Object.create(null);
                self.products.forEach(function (p) {
                    rec[p.key] = 0;
                });
            });

            callback(records);
            return;
        }

        var chunkSize = 150;
        var chunks = [];

        for (var i = 0; i < ids.length; i += chunkSize) {
            chunks.push(ids.slice(i, i + chunkSize));
        }

        var byId = Object.create(null);
        var seenDetails = Object.create(null);
        var done = 0;
        var hadError = false;

        function finishOne() {
            done++;

            if (done < chunks.length) return;

            // Calculate each exact product code before merging report columns.
            // One code's closing stock must never complete another code's sale.
            try {
                records.forEach(function (rec) {
                    var bag = byId[String(rec.idchamcong)] || {};
                    rec.soldCases = Object.create(null);
                    rec.soldExact = Object.create(null);
                    self.products.forEach(function (p) {
                        rec[p.key] = 0;
                        rec.soldCases[p.key] = 0;
                    });
                    rec._dailySales = Object.create(null);
                    Object.keys(bag).forEach(function (code) {
                        var x = bag[code], key = self.productKey(code);
                        if (!key) return;
                        rec._dailySales[code] = {
                            key: self.salesSourceKey(rec.idchamcong, code),
                            idchamcong: rec.idchamcong,
                            idchamcongct: x.cId || null,
                            masanpham: code,
                            x: x.a,
                            y: x.n,
                            z: x.hasC ? x.c : null,
                            baseZ: x.hasC ? x.c : null,
                            sold: x.hasC ? Math.max(0, x.a + x.n - x.c) : 0,
                            baseSold: x.hasC ? Math.max(0, x.a + x.n - x.c) : 0,
                            hasZ: !!x.hasC
                        };
                    });
                    self.rebuildRecordSales(rec);
                });
            } catch (error) {
                NUT.alert(error.message, "red");
                return;
            }

            if (hadError) {
                NUT.alert(
                    "Không đọc đủ dữ liệu sản lượng " +
                    "(chamcong_ct). Dừng xuất báo cáo " +
                    "để tránh sai số. Hãy xuất lại báo cáo.",
                    "red"
                );
                return;
            }

            callback(records);
        }

        chunks.forEach(function (chunk) {
            NUT.ds.select({
                url: self.url + "data/chamcong_ct",
                limit: 20000,
                orderby: "idchamcongct",
                where: [[
                    "idchamcong",
                    "in",
                    chunk.join("','")
                ]]
            }, function (resCt) {
                if (
                    !(resCt && resCt.success) ||
                    (resCt.result || []).length >= 20000
                ) {
                    hadError = true;
                    finishOne();
                    return;
                }

                (resCt.result || []).forEach(function (row) {
                    var id = String(row.idchamcong);
                    var code = String(row.masanpham || "").trim().toUpperCase();
                    if (!self.productKey(code)) return;
                    var key = code;

                    var bag = byId[id] || (byId[id] = {});

                    if (!bag[key]) {
                        bag[key] = {
                            a: 0,
                            n: 0,
                            c: 0,
                            hasC: false,
                            cId: null
                        };
                    }

                    var qty = Math.max(0, Number(row.soluong) || 0);
                    var kind = Number(row.daucuoi);
                    var unique = JSON.stringify([id, String(row.masanpham || "").trim().toUpperCase(), kind]);
                    if (seenDetails[unique]) return;
                    seenDetails[unique] = true;

                    if (kind === 0) {
                        bag[key].a += qty;
                    } else if (kind === 2) {
                        bag[key].n += qty;
                    } else if (kind === 1) {
                        bag[key].c += qty;
                        bag[key].hasC = true;
                        bag[key].cId = row.idchamcongct || null;
                    }
                });

                finishOne();
            });
        });
    },

    runReport: function () {
        var self = DailySanLuongReport;

        var nam = Number(
            document.getElementById("num_Year").value
        );

        var thang = Number(
            document.getElementById("num_Month").value
        );

        if (!Number.isInteger(nam) || nam < 1 || nam > 9999 || !Number.isInteger(thang) || thang < 1 || thang > 12) {
            NUT.alert(
                "Nhập năm, tháng trước khi thực hiện!",
                "yellow"
            );
            return;
        }

        var employeeTag = n$.user.tag;
        var cbo = employeeTag ? null : document.getElementById("cbo_ThiTruong");
        var thiTruong = cbo ? String(cbo.value).trim() : "";
        var thiTruongText = "";

        if (
            cbo &&
            cbo.options &&
            cbo.selectedIndex >= 0 &&
            thiTruong
        ) {
            thiTruongText = cbo.options[cbo.selectedIndex].text;
        }

        var vitrilv = employeeTag ? "" : document
            .getElementById("cbo_ViTri").value;

        // var dulieu = document
        //     .getElementById("chk_Edit").checked ? 1 : 0;

        var date =
            nam + "-" +
            String(thang).padStart(2, "0") +
            "-15";

        NUT.ds.select({
            url: self.url + "data/chucvuhabeco",
            limit: 10000,
            where: [
                ["machucvu", "in", "TF','TL','GDCN"],
                [
                    "or",
                    ["ngaybatdau", "is", null],
                    ["ngaybatdau", "<=", date]
                ],
                [
                    "or",
                    ["ngayketthuc", "is", null],
                    ["ngayketthuc", ">=", date]
                ]
            ]
        }, function (res2) {
            if (!res2.success) {
                NUT.alert(
                    "Không lấy được dữ liệu chức vụ!",
                    "yellow"
                );
                return;
            }

            var lookupTL = {};
            var lookupTF = {};
            var gdcn = [];

            (res2.result || []).forEach(function (cv) {
                if (cv.machucvu == "TL") {
                    lookupTL[cv.makhuvuc] = cv.hoten;
                } else if (cv.machucvu == "TF") {
                    lookupTF[cv.makhuvuc] = cv.hoten;
                } else if (
                    cv.machucvu == "GDCN" &&
                    cv.hoten &&
                    gdcn.indexOf(cv.hoten) < 0
                ) {
                    gdcn.push(cv.hoten);
                }
            });

            var loadChamCong = function (lookupChiTieu) {
                var where = [
                    ["nam", "=", nam],
                    ["thang", "=", thang]
                    //["madoitac", "=", "HABECO"],
                    //["dulieu", "=", dulieu]
                ];

                // Lọc thị trường trên dữ liệu trả về, giống DailyCheckInoutReport.

                if (employeeTag) where.push(["manhanvien", "=", employeeTag]);

                if (vitrilv == "BA") {
                    where.push(["vitrilv", "=", "BA"]);
                } else if (vitrilv) {
                    where.push(["vitrilv", "like", vitrilv + "*"]);
                }

                NUT.ds.select({
                    url: self.url + "data/chamcong_v",
                    limit: 20000,
                    orderby: "sttkv,stt,madiemban",
                    where: where
                }, async function (res) {
                    if (!res.success) {
                        NUT.alert(
                            "Không đọc được dữ liệu chamcong_v.",
                            "yellow"
                        );
                        return;
                    }

                    var data = res.result || [];
                    if (employeeTag) data = data.filter(function (rec) { return rec.manhanvien === employeeTag; });
                    if ((res.result || []).length >= 20000) {
                        NUT.alert(
                            "Dữ liệu tháng chạm giới hạn 20000 dòng. " +
                            "Hãy chọn thêm vị trí để tránh xuất thiếu dữ liệu.",
                            "red"
                        );
                        return;
                    }

                    if (thiTruong) {
                        data = data.filter(function (rec) {
                            return String(rec.vung == null ? "" : rec.vung).trim() === thiTruong;
                        });
                    }
                    if (!data.length) {
                        NUT.alert("Không có dữ liệu báo cáo!", "yellow");
                        return;
                    }

                    self.unmapped = {};
                    self.attachSoldQty(
                        data,
                        function (rowsWithSold) {
                            var miss = Object.keys(self.unmapped);
                            if (miss.length) {
                                NUT.notify("Mã sản phẩm chưa có cột báo cáo, không được cộng: " + miss.join(", "), "yellow");
                            }

                            self.renderReport(
                                rowsWithSold,
                                nam,
                                thang,
                                thiTruongText,
                                vitrilv,
                                lookupTL,
                                lookupTF,
                                gdcn,
                                lookupChiTieu
                            );
                        }
                    );

                });
            };

            var targetWhere = [["nam", "=", nam], ["thang", "=", thang], ["madoitac", "=", "HABECO"]];
            if (employeeTag) targetWhere.push(["manhanvien", "=", employeeTag]);

            NUT.ds.select({
                url: self.url + "data/chitieu",
                limit: 20000,
                where: targetWhere
            }, function (res3) {
                if (
                    !res3.success ||
                    (res3.result || []).length >= 20000
                ) {
                    NUT.alert(
                        "Không lấy được dữ liệu chỉ tiêu!",
                        "yellow"
                    );
                    return;
                }

                var idToNv = {};
                var ids = [];

                (res3.result || []).filter(function (h) {
                    return !employeeTag || h.manhanvien === employeeTag;
                }).forEach(function (h) {
                    idToNv[h.idchitieu] = h.manhanvien;
                    ids.push(h.idchitieu);
                });

                if (!ids.length) {
                    loadChamCong({});
                    return;
                }

                NUT.ds.select({
                    url: self.url + "data/chitieu_ct",
                    limit: 20000,
                    where: [[
                        "idchitieu",
                        "in",
                        ids.join("','")
                    ]]
                }, function (res4) {
                    if (
                        !res4.success ||
                        (res4.result || []).length >= 20000
                    ) {
                        NUT.alert(
                            "Không lấy được chi tiết chỉ tiêu!",
                            "yellow"
                        );
                        return;
                    }

                    var lookupChiTieu = {};

                    (res4.result || []).forEach(function (d) {
                        var ma = idToNv[d.idchitieu];

                        if (ma === undefined) return;

                        var key = self.ctKey(d.masanpham);

                        if (!key) return;

                        var ct = lookupChiTieu[ma] ||
                            (lookupChiTieu[ma] = { focusKeys: {}, focusTargets: {} });

                        ct[key] =
                            (ct[key] || 0) +
                            (Number(d.soluong) || 0);
                        if (self.isFocus(d.trongdiem)) {
                            ct.focusKeys[key] = true;
                            ct.focusTargets[key] = (ct.focusTargets[key] || 0) +
                                (Number(d.soluong) || 0);
                        }
                    });

                    loadChamCong(lookupChiTieu);
                });
            });
        });
    },

    draftStorageKey: function (nam, thang, thiTruong, vitrilv) {
        var user = n$ && n$.user || {};
        return [
            "DailySanLuongReport",
            user.siteid || "",
            user.userid || user.username || user.tag || "",
            nam,
            thang,
            thiTruong || "",
            vitrilv || ""
        ].join(":");
    },

    readDraft: function (key) {
        try {
            var raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    },

    writeDraft: function (key, changes) {
        try {
            localStorage.setItem(key, JSON.stringify({
                version: 1,
                changes: changes,
                savedAt: new Date().toISOString()
            }));
        } catch (e) {
            console.warn("[DailySanLuongReport] Không lưu được bản nháp:", e.message);
        }
    },

    removeDraft: function (key) {
        try {
            localStorage.removeItem(key);
        } catch (e) {
            console.warn("[DailySanLuongReport] Không xóa được bản nháp:", e.message);
        }
    },

    applyDraft: function (records, draft) {
        var self = DailySanLuongReport;
        var changes = draft && draft.changes || {};

        records.forEach(function (rec) {
            Object.keys(rec._dailySales || {}).forEach(function (code) {
                var source = rec._dailySales[code];
                var change = changes[source.key];

                if (!change || Number(source.baseZ == null ? null : source.baseZ) !== Number(change.baseZ)) return;

                var sold = Number(change.sold);
                var z = Number(source.x || 0) + Number(source.y || 0) - sold;

                if (!Number.isInteger(sold) || sold < 0 || z < 0) return;

                source.sold = sold;
                source.z = z;
                source.hasZ = true;
            });
            self.rebuildRecordSales(rec);
        });
    },

    renderReport: function (
        data,
        nam,
        thang,
        thiTruongText,
        vitrilv,
        lookupTL,
        lookupTF,
        gdcn,
        lookupChiTieu
    ) {
        var self = DailySanLuongReport;
        var draftKey = self.draftStorageKey(nam, thang, thiTruongText, vitrilv);
        var draft = self.readDraft(draftKey);

        self.applyDraft(data, draft);

        var win = window.open(
            "site/" + n$.user.siteid + "/" +
            n$.app.appid + "/DailySanLuongReport.html"
        );

        if (!win) {
            NUT.alert(
                "Trình duyệt đã chặn cửa sổ báo cáo!",
                "yellow"
            );
            return;
        }

        var editor = {
            active: false,
            saving: false,
            draftNotice: !!draft,
            timer: null
        };
        var widthStorageKey = draftKey + ":widths";

        function readColumnWidths() {
            try {
                var raw = localStorage.getItem(widthStorageKey);
                var values = raw ? JSON.parse(raw) : [];
                return Array.isArray(values) ? values : [];
            } catch (e) {
                return [];
            }
        }

        function writeColumnWidths(widths) {
            try {
                localStorage.setItem(widthStorageKey, JSON.stringify(widths));
            } catch (e) {
                console.warn("[DailySanLuongReport] Không lưu được độ rộng cột:", e.message);
            }
        }

        function attachColumnResize(table, widths) {
            var rows = table.tHead ? Array.prototype.slice.call(table.tHead.rows) : [];
            var occupied = [];
            var handles = [];

            rows.forEach(function (tr, rowIndex) {
                var col = 0;
                Array.prototype.forEach.call(tr.cells, function (th) {
                    while (occupied[col] && occupied[col] > rowIndex) col++;

                    var span = th.colSpan || 1;
                    var rowSpan = th.rowSpan || 1;
                    var end = col + span - 1;

                    if (rowSpan > 1 || rowIndex === rows.length - 1) {
                        handles.push({ th: th, col: end });
                    }

                    for (var i = col; i <= end; i++) {
                        occupied[i] = rowIndex + rowSpan;
                    }
                    col = end + 1;
                });
            });

            handles.forEach(function (item) {
                var handle = table.ownerDocument.createElement("span");
                handle.className = "daily-col-resizer";
                handle.title = "Kéo để đổi độ rộng cột";
                item.th.appendChild(handle);

                handle.addEventListener("pointerdown", function (event) {
                    event.preventDefault();
                    event.stopPropagation();

                    var colEl = table.querySelectorAll("col")[item.col];
                    if (!colEl) return;

                    var startX = event.clientX;
                    var startWidth = parseFloat(colEl.style.width) ||
                        item.th.getBoundingClientRect().width;
                    var startTableWidth = table.getBoundingClientRect().width;
                    var doc = table.ownerDocument;
                    var minWidth = 42;

                    function move(e) {
                        var next = Math.max(minWidth, startWidth + e.clientX - startX);
                        var delta = next - startWidth;
                        colEl.style.width = next + "px";
                        table.style.width = Math.max(100, startTableWidth + delta) + "px";
                        widths[item.col] = Math.round(next);
                    }

                    function stop() {
                        doc.removeEventListener("pointermove", move);
                        doc.removeEventListener("pointerup", stop);
                        doc.removeEventListener("pointercancel", stop);
                        doc.body.style.userSelect = "";
                        writeColumnWidths(widths);
                    }

                    doc.body.style.userSelect = "none";
                    doc.addEventListener("pointermove", move);
                    doc.addEventListener("pointerup", stop);
                    doc.addEventListener("pointercancel", stop);
                });
            });
        }

        function allSources() {
            var out = [];
            data.forEach(function (rec) {
                Object.keys(rec._dailySales || {}).forEach(function (code) {
                    out.push({ rec: rec, source: rec._dailySales[code] });
                });
            });
            return out;
        }

        function changedSources() {
            return allSources().filter(function (item) {
                return Number(item.source.sold) !== Number(item.source.baseSold);
            });
        }

        function sourceForKey(key) {
            var found = null;
            allSources().some(function (item) {
                if (item.source.key === key) {
                    found = item;
                    return true;
                }
                return false;
            });
            return found;
        }

        function saveDraft() {
            var changes = {};
            changedSources().forEach(function (item) {
                changes[item.source.key] = {
                    sold: Number(item.source.sold),
                    baseZ: item.source.baseZ
                };
            });

            if (Object.keys(changes).length) self.writeDraft(draftKey, changes);
            else self.removeDraft(draftKey);
            editor.draftNotice = Object.keys(changes).length > 0;
        }

        function setSourceSale(item, value) {
            var source = item.source;
            var sold = Number(value);
            var z = Number(source.x || 0) + Number(source.y || 0) - sold;

            if (!Number.isInteger(sold) || sold < 0) {
                return { ok: false, message: "Sản lượng phải là số nguyên không âm." };
            }
            if (z < 0) {
                return {
                    ok: false,
                    message: "Tồn cuối âm: " + source.masanpham +
                        " (Tồn đầu + Nhập NPP không đủ cho sản lượng này)."
                };
            }

            source.sold = sold;
            source.z = z;
            source.hasZ = true;
            self.rebuildRecordSales(item.rec);
            return { ok: true };
        }

        function sourceLabel(item) {
            var source = item.source;
            return source.masanpham + " · lần " + source.idchamcong +
                " · Tồn đầu " + source.x +
                " · Nhập " + source.y;
        }

        function setEditMessage(text, bad) {
            var box = docById("dailyEditMessage");
            if (!box) return;
            box.textContent = text || "";
            box.style.color = bad ? "#b91c1c" : "#166534";
            box.hidden = !text;
        }

        function docById(id) {
            return win.document && win.document.getElementById(id);
        }

        function focusInput(key) {
            var input = null;
            Array.prototype.some.call(
                win.document.querySelectorAll("input[data-daily-source]"),
                function (el) {
                    if (el.getAttribute("data-daily-source") === key) {
                        input = el;
                        return true;
                    }
                    return false;
                }
            );
            if (input) {
                input.focus();
                input.select();
            }
        }

        function redraw(key) {
            draw();
            if (key) focusInput(key);
        }

        function scheduleRedraw(key) {
            clearTimeout(editor.timer);
            editor.timer = setTimeout(function () {
                redraw(key);
            }, 120);
        }

        function openDetailEditor(items) {
            if (!editor.active || !items.length) return;
            var old = docById("dailyDetailEditor");
            if (old) old.remove();

            var overlay = win.document.createElement("div");
            overlay.id = "dailyDetailEditor";
            overlay.style.cssText = "position:fixed;inset:0;z-index:20;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;padding:16px";

            var box = win.document.createElement("div");
            box.style.cssText = "width:min(720px,100%);max-height:90vh;overflow:auto;background:#fff;border:1px solid #999;padding:14px;box-shadow:0 6px 24px rgba(0,0,0,.25)";
            box.innerHTML = "<h3 style='margin:0 0 10px'>Chỉnh sản lượng chi tiết</h3>" +
                "<p style='margin:0 0 10px;color:#555'>Sửa từng bản ghi nguồn. Tồn đầu và Nhập NPP được giữ cố định.</p>" +
                "<table style='width:100%;border-collapse:collapse'>" +
                "<thead><tr><th style='text-align:left'>Nguồn</th><th>Tồn đầu</th><th>Nhập</th><th>Sản lượng</th><th>Tồn cuối</th></tr></thead>" +
                "<tbody></tbody></table>" +
                "<div class='daily-detail-error' style='color:#b91c1c;min-height:20px;margin-top:8px'></div>" +
                "<div style='display:flex;justify-content:flex-end;gap:8px;margin-top:10px'>" +
                "<button type='button' data-action='cancel'>Hủy</button>" +
                "<button type='button' data-action='ok'>Áp dụng</button></div>";
            overlay.appendChild(box);
            win.document.body.appendChild(overlay);

            var tbody = box.querySelector("tbody");
            items.forEach(function (item) {
                var s = item.source;
                var tr = win.document.createElement("tr");
                tr.innerHTML = "<td>" + sourceLabel(item) + "</td>" +
                    "<td style='text-align:right'>" + s.x + "</td>" +
                    "<td style='text-align:right'>" + s.y + "</td>" +
                    "<td><input type='number' min='0' step='1' value='" + s.sold + "' style='width:100%;box-sizing:border-box' data-source-key='" + s.key.replace(/"/g, "&quot;") + "'></td>" +
                    "<td class='daily-detail-z' style='text-align:right'>" + s.z + "</td>";
                tbody.appendChild(tr);
                var input = tr.querySelector("input");
                input.addEventListener("input", function () {
                    var sold = Number(input.value);
                    var z = Number(s.x || 0) + Number(s.y || 0) - sold;
                    tr.querySelector(".daily-detail-z").textContent = String(z);
                    if (!Number.isInteger(sold) || sold < 0 || z < 0) {
                        input.style.borderColor = "#dc2626";
                    } else {
                        input.style.borderColor = "";
                    }
                });
            });

            box.querySelector("[data-action=cancel]").onclick = function () {
                overlay.remove();
            };
            box.querySelector("[data-action=ok]").onclick = function () {
                var invalid = "";
                var values = [];
                Array.prototype.forEach.call(tbody.querySelectorAll("input"), function (input) {
                    var item = sourceForKey(input.getAttribute("data-source-key"));
                    var sold = Number(input.value);
                    var z = item
                        ? Number(item.source.x || 0) + Number(item.source.y || 0) - sold
                        : -1;
                    if (!item || !Number.isInteger(sold) || sold < 0 || z < 0) {
                        invalid = !item
                            ? "Không tìm thấy nguồn dữ liệu."
                            : z < 0
                                ? "Có sản lượng làm tồn cuối âm."
                                : "Sản lượng phải là số nguyên không âm.";
                    } else {
                        values.push({ item: item, sold: sold });
                    }
                });
                if (invalid) {
                    box.querySelector(".daily-detail-error").textContent = invalid;
                    return;
                }
                values.forEach(function (value) {
                    setSourceSale(value.item, value.sold);
                });
                overlay.remove();
                saveDraft();
                redraw();
            };
        }

        function bindEditorCells() {
            if (!editor.active) return;
            Array.prototype.forEach.call(
                win.document.querySelectorAll("input[data-daily-source]"),
                function (input) {
                    input.addEventListener("input", function () {
                        var item = sourceForKey(input.getAttribute("data-daily-source"));
                        var result = item && setSourceSale(item, Number(input.value));
                        if (!result || !result.ok) {
                            editor.invalid = true;
                            input.setCustomValidity(result ? result.message : "Nguồn dữ liệu không tồn tại.");
                            input.classList.add("daily-invalid");
                            setEditMessage(result ? result.message : "Nguồn dữ liệu không tồn tại.", true);
                            return;
                        }
                        editor.invalid = false;
                        input.setCustomValidity("");
                        input.classList.remove("daily-invalid");
                        setEditMessage("", false);
                        saveDraft();
                        scheduleRedraw(item.source.key);
                    });
                }
            );
            Array.prototype.forEach.call(
                win.document.querySelectorAll("[data-daily-detail]"),
                function (cell) {
                    cell.addEventListener("click", function () {
                        var keys = JSON.parse(cell.getAttribute("data-daily-detail") || "[]");
                        openDetailEditor(keys.map(sourceForKey).filter(Boolean));
                    });
                }
            );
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
                setEditMessage(editor.draftNotice ? "Đã khôi phục bản nháp từ trình duyệt." : "", false);
                draw();
            };
            doc.getElementById("dailyCancel").onclick = function () {
                allSources().forEach(function (item) {
                    item.source.sold = item.source.baseSold;
                    item.source.z = item.source.baseZ;
                    item.source.hasZ = item.source.baseZ != null;
                    self.rebuildRecordSales(item.rec);
                });
                self.removeDraft(draftKey);
                editor.draftNotice = false;
                editor.active = false;
                setEditMessage("", false);
                draw();
            };
            doc.getElementById("dailySave").onclick = saveChanges;
        }

        function setEditorButtons() {
            var edit = docById("dailyEdit"), save = docById("dailySave"), cancel = docById("dailyCancel");
            if (!edit || !save || !cancel) return;
            edit.hidden = editor.active;
            save.hidden = !editor.active;
            cancel.hidden = !editor.active;
            save.disabled = editor.saving;
            cancel.disabled = editor.saving;
        }

        function updateDetail(item) {
            return new Promise(function (resolve, reject) {
                var source = item.source;
                if (source.idchamcongct == null) {
                    NUT.ds.insert({
                        url: self.url + "data/chamcong_ct",
                        data: {
                            idchamcong: source.idchamcong,
                            masanpham: source.masanpham,
                            daucuoi: 1,
                            soluong: source.z
                        }
                    }, function (res) {
                        if (!res || !res.success) return reject(new Error(res && res.result || "Không thêm được tồn cuối."));
                        var raw = res.result;
                        var id = Array.isArray(raw) ? raw[0] : raw;
                        if (id && typeof id === "object") id = id.idchamcongct || id.id;
                        if (id != null && id !== "") source.idchamcongct = id;
                        resolve(res);
                    });
                    return;
                }
                NUT.ds.update({
                    url: self.url + "data/chamcong_ct",
                    where: ["idchamcongct", "=", source.idchamcongct],
                    data: { daucuoi: 1, soluong: source.z }
                }, function (res) {
                    if (!res || !res.success) return reject(new Error(res && res.result || "Không cập nhật được tồn cuối."));
                    resolve(res);
                });
            });
        }

        function saveChanges() {
            if (editor.saving) return;
            var badInput = null;
            Array.prototype.some.call(
                win.document.querySelectorAll("input[data-daily-source]"),
                function (input) {
                    var item = sourceForKey(input.getAttribute("data-daily-source"));
                    var sold = Number(input.value);
                    var z = item
                        ? Number(item.source.x || 0) + Number(item.source.y || 0) - sold
                        : -1;
                    if (!item || !Number.isInteger(sold) || sold < 0 || z < 0) {
                        badInput = item && z < 0
                            ? "Có sản lượng làm tồn cuối âm."
                            : "Sản lượng phải là số nguyên không âm.";
                        return true;
                    }
                    return false;
                }
            );
            if (badInput) {
                setEditMessage(badInput, true);
                return;
            }
            var changes = changedSources();
            var invalid = changes.filter(function (item) {
                var source = item.source;
                return !Number.isInteger(Number(source.sold)) ||
                    Number(source.sold) < 0 ||
                    Number(source.z) < 0;
            });
            if (invalid.length) {
                setEditMessage("Có sản lượng làm tồn cuối âm hoặc không hợp lệ.", true);
                return;
            }
            if (!changes.length) {
                editor.active = false;
                draw();
                return;
            }

            editor.saving = true;
            setEditorButtons();
            Promise.all(changes.map(updateDetail)).then(function () {
                changes.forEach(function (item) {
                    item.source.baseSold = item.source.sold;
                    item.source.baseZ = item.source.z;
                    item.source.hasZ = true;
                });
                self.removeDraft(draftKey);
                editor.draftNotice = false;
                editor.active = false;
                editor.saving = false;
                draw();
                NUT.notify("Đã lưu sản lượng và tồn cuối.", "lime");
            }).catch(function (error) {
                editor.saving = false;
                saveDraft();
                setEditorButtons();
                setEditMessage(error.message, true);
                NUT.notify(error.message, "red");
            });
        }

        var draw = function () {
            var doc = win.document;
            ensureEditorControls(doc);
            setEditorButtons();
            if (editor.draftNotice && !editor.active) {
                setEditMessage("Có bản nháp chưa lưu trong trình duyệt.", false);
            }

            var need = [
                "tblReport",
                "tblHead",
                "tblData",
                "labGDCN",
                "labThangNam",
                "labThiTruong",
                "labNgayBaoCao"
            ];

            var missing = need.filter(function (id) {
                return !doc.getElementById(id);
            });

            if (missing.length) {
                NUT.alert(
                    "Template HTML thiếu id: " +
                    missing.join(", "),
                    "yellow"
                );
                return;
            }

            var table = doc.getElementById("tblReport");
            var head = doc.getElementById("tblHead");
            var body = doc.getElementById("tblData");

            var P = self.products;
            var NP = P.length;
            var CT = self.ctCols;
            var NCT = CT.length;

            var soNgay = new Date(nam, thang, 0).getDate();
            // Tuần thứ Hai–Chủ nhật trong tháng; tuần 5 nhận toàn bộ ngày còn lại để không có tuần 6.
            var weeks = [];
            var weekByDay = [];
            var weekEnd = 7 - ((new Date(nam, thang - 1, 1).getDay() + 6) % 7);
            for (var start = 1; start <= soNgay; start = weekEnd + 1, weekEnd += 7) {
                var end = weeks.length === 4 ? soNgay : Math.min(weekEnd, soNgay);
                for (var day = start; day <= end; day++) weekByDay[day] = weeks.length;
                weeks.push({ start: start, end: end });
                if (end === soNgay) break;
            }

            var weeklyLabels = P.map(function (p) {
                var sizes = [];
                Object.keys(self.ketByCode || {}).forEach(function (code) {
                    if ((self.maSanPhamCT[code] || code.toLowerCase()) !== p.key) return;
                    var ket = self.ketByCode[code];
                    if (sizes.indexOf(ket) < 0) sizes.push(ket);
                });
                return p.label + (sizes.length ? " " + sizes.join("/") : "");
            });

            function num(v) {
                var n = Number(v);
                return isNaN(n) ? 0 : n;
            }

            function pad2(n) {
                return String(n).padStart(2, "0");
            }

            function r1(v) {
                var rounded = Math.round(v * 10) / 10;
                return rounded === 0 ? "" : rounded.toFixed(1).replace(".", ",");
            }

            function r2(v) {
                return String(Math.round(v * 100) / 100);
            }

            function zeros(n) {
                var a = [];

                for (var i = 0; i < n; i++) {
                    a.push(0);
                }

                return a;
            }

            function pct(a, b) {
                return b
                    ? Math.round(100 * a / b) + "%"
                    : "";
            }

            doc.getElementById("labGDCN").textContent =
                gdcn.join(" + ");

            doc.getElementById("labThangNam").textContent =
                pad2(thang) + "/" + nam;

            doc.getElementById("labThiTruong").textContent =
                thiTruongText ||
                n$.user.kvhcnames ||
                "Tất cả";

            doc.getElementById("labNgayBaoCao").textContent =
                "Ngày báo cáo: " +
                new Date().toLocaleString("vi-VN");

            // Loại trùng bản ghi do JOIN.
            var seenId = Object.create(null);

            var rows = data.filter(function (rec) {
                if (
                    rec.idchamcong === null ||
                    rec.idchamcong === undefined
                ) {
                    return true;
                }

                var id = String(rec.idchamcong);

                if (seenId[id]) return false;

                seenId[id] = true;

                return true;
            });

            // Mỗi nhân viên + điểm bán một dòng Daily.
            var groups = Object.create(null);

            rows.forEach(function (rec) {
                var key = JSON.stringify([
                    rec.manhanvien,
                    rec.madiemban
                ]);

                var g = groups[key];

                if (!g) {
                    g = groups[key] = {
                        info: rec,
                        days: [],
                        sources: [],
                        cases: zeros(NP),
                        weekly: weeks.map(function () { return zeros(NP); })
                    };
                }

                var day = Number(rec.ngay);

                if (!day || day < 1 || day > soNgay) return;

                var arr = g.days[day];

                if (!arr) {
                    arr = g.days[day] = zeros(NP);
                }

                var sourceDay = g.sources[day] || (g.sources[day] = {});
                for (var j = 0; j < NP; j++) {
                    arr[j] += Math.max(
                        0,
                        num(rec[P[j].key])
                    );
                    g.cases[j] += num((rec.soldCases || {})[P[j].key]);
                    // Reuse exact-code conversions from sanpham.ket; never divide a merged column again.
                    g.weekly[weekByDay[day]][j] += num((rec.soldCases || {})[P[j].key]);
                }

                Object.keys(rec._dailySales || {}).forEach(function (code) {
                    var source = rec._dailySales[code];
                    var product = self.productKey(code);
                    if (!product) return;
                    var list = sourceDay[product] || (sourceDay[product] = []);
                    list.push({ rec: rec, source: source });
                });
            });

            var keys = Object.keys(groups).sort(function (a, b) {
                var x = groups[a].info;
                var y = groups[b].info;

                return num(x.sttkv) - num(y.sttkv) ||
                    num(x.stt) - num(y.stt) ||
                    String(x.manhanvien || "")
                        .localeCompare(String(y.manhanvien || "")) ||
                    String(x.madiemban || "")
                        .localeCompare(String(y.madiemban || ""));
            });

            var dayTot = [];

            for (var d = 1; d <= soNgay; d++) {
                dayTot[d] = zeros(NP);
            }

            var totalSum = zeros(NP);
            var grandTotal = 0;
            var totalTd = 0;
            var weeklyTotals = weeks.map(function () { return zeros(NP); });

            var list = keys.map(function (key) {
                var g = groups[key];
                var sum = zeros(NP);
                var tdSum = 0;
                var employeeTarget = lookupChiTieu[String(g.info.manhanvien)];
                var focusKeys = employeeTarget ? employeeTarget.focusKeys : {};

                for (var d = 1; d <= soNgay; d++) {
                    var arr = g.days[d];

                    if (!arr) continue;

                    for (var j = 0; j < NP; j++) {
                        var v = arr[j];

                        if (!v) continue;

                        dayTot[d][j] += v;
                        sum[j] += v;
                    }
                }

                var grand = 0;

                // Convert before summing; round only for display.
                for (var j = 0; j < NP; j++) {
                    sum[j] = g.cases[j];

                    grand += sum[j];
                    totalSum[j] += sum[j];

                    if (focusKeys[self.ctMerge[P[j].key] || P[j].key]) {
                        tdSum += sum[j];
                    }
                }

                grandTotal += grand;
                totalTd += tdSum;
                g.weekly.forEach(function (values, wi) {
                    values.forEach(function (value, pi) { weeklyTotals[wi][pi] += value; });
                });

                return {
                    g: g,
                    rec: g.info,
                    sum: sum,
                    grand: grand,
                    tdSum: tdSum,
                    ct: null,
                    pct: null
                };
            });

            /*
             * Gom bằng mã NV, không phụ thuộc các dòng
             * của nhân viên có nằm liền nhau hay không.
             */
            var emps = [];
            var byNv = Object.create(null);

            list.forEach(function (r, i) {
                var ma = String(r.rec.manhanvien);
                var e = byNv[ma];

                if (!e) {
                    e = byNv[ma] = {
                        ma: ma,
                        first: i,
                        nvSum: 0,
                        nvTd: 0
                    };

                    emps.push(e);
                }

                e.nvSum += r.grand;
                e.nvTd += r.tdSum;
            });

            var ctTot = zeros(NCT);
            var ctSumTot = 0;
            var ctTdTot = 0;

            emps.forEach(function (e) {
                var ct = lookupChiTieu[e.ma];

                if (!ct) return;

                var sumct = 0;

                for (var k = 0; k < NCT; k++) {
                    var v = num(ct[CT[k].key]);

                    sumct += v;
                    ctTot[k] += v;
                }

                var sumcttd = 0;
                var focusNames = [];

                CT.forEach(function (c) {
                    if (!ct.focusKeys[c.key]) return;

                    sumcttd += num(ct.focusTargets[c.key]);

                    if (num(ct.focusTargets[c.key]) > 0) {
                        var name =
                            c.key === "keg" ? "K" :
                            c.key === "hanoiprel" ? "Pre lon" :
                            c.key === "hanoipre" ? "Pre chai" :
                            c.label;

                        focusNames.push(name);
                    }
                });

                ctSumTot += sumct;
                ctTdTot += sumcttd;

                // KPI và % ghi tại dòng đầu của NV.
                list[e.first].focusName = focusNames.join("+");

                list[e.first].ct = {
                    row: ct,
                    sumct: sumct,
                    sumcttd: sumcttd
                };

                list[e.first].pct = {
                    dat: pct(e.nvSum, sumct),
                    td: pct(e.nvTd, sumcttd)
                };
            });

            var daysWidths = [];
            var sumWidths = [];

            for (var i = 0; i < soNgay * NP; i++) {
                daysWidths.push(self.widthSP);
            }

            // KPI: 6 sản phẩm + tổng.
            for (var i = 0; i < NCT + 1; i++) {
                sumWidths.push(self.widthCT);
            }

            // Tháng: 8 sản phẩm + tổng + %.
            for (var i = 0; i < NP + 2; i++) {
                sumWidths.push(self.widthSum);
            }

            // Trọng điểm: khoán + thực đạt + % + tên.
            for (var i = 0; i < 4; i++) {
                sumWidths.push(self.widthCT);
            }

            var widths = self.widthFixed.concat(
                self.summaryFirst
                    ? sumWidths.concat(daysWidths)
                    : daysWidths.concat(sumWidths)
            );
            weeks.forEach(function () {
                for (var j = 0; j < NP + 1; j++) widths.push(self.widthSum);
            });
            var savedWidths = readColumnWidths();
            widths = widths.map(function (width, index) {
                var saved = Number(savedWidths[index]);
                return Number.isFinite(saved) && saved >= 42 ? saved : width;
            });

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

            function addTh(
                tr,
                text,
                rowSpan,
                colSpan,
                cls
            ) {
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

            addTh(
                tr1,
                "Địa chỉ làm việc của NVTT",
                1,
                addressCols.length
            );

            addressCols.forEach(function (label) {
                addTh(tr2, label, 1, 1);
            });

            var addDayHeaders = function () {
                for (var d = 1; d <= soNgay; d++) {
                    var alt = d % 2 === 0 ? "alt" : "";

                    addTh(tr1, pad2(d), 1, NP, alt);

                    for (var j = 0; j < NP; j++) {
                        addTh(tr2, P[j].label, 1, 1, alt);
                    }
                }
            };

            var addSumHeaders = function () {
                var period = pad2(thang) + "/" + nam;

                addTh(
                    tr1,
                    "Chỉ tiêu KPI tháng " + period,
                    1,
                    NCT + 1,
                    "ctc"
                );

                CT.forEach(function (c) {
                    addTh(tr2, c.label, 1, 1, "ctc");
                });

                addTh(
                    tr2,
                    "Tổng chỉ tiêu KPI",
                    1,
                    1,
                    "ctc tot"
                );

                addTh(
                    tr1,
                    "Tổng tháng " + period,
                    1,
                    NP + 2,
                    "qd"
                );

                P.forEach(function (p) {
                    addTh(tr2, p.label, 1, 1, "qd");
                });

                addTh(
                    tr2,
                    "Tổng tháng " + pad2(thang),
                    1,
                    1,
                    "qd tot"
                );

                addTh(
                    tr2,
                    "% Thực đạt Tổng",
                    1,
                    1,
                    "pc"
                );

                addTh(
                    tr1,
                    "Sản lượng trọng điểm",
                    1,
                    3,
                    "ctc"
                );

                addTh(
                    tr2,
                    "Chỉ tiêu tổng SP trọng điểm",
                    1,
                    1,
                    "ctc"
                );

                addTh(
                    tr2,
                    "Tổng thực đạt trọng điểm",
                    1,
                    1,
                    "ctc"
                );

                addTh(
                    tr2,
                    "% Thực đạt trọng điểm",
                    1,
                    1,
                    "pc"
                );

                addTh(
                    tr1,
                    "Sản phẩm trọng điểm",
                    2,
                    1,
                    "ctc"
                );
            };

            if (self.summaryFirst) {
                addSumHeaders();
                addDayHeaders();
            } else {
                addDayHeaders();
                addSumHeaders();
            }
            weeks.forEach(function (week, wi) {
                var cls = wi % 2 === 0 ? "qd" : "alt";
                addTh(tr1, "Tuần " + (wi + 1) + " (" + pad2(week.start) + "–" +
                    pad2(week.end) + "/" + pad2(thang) + "/" + nam + ") – Thùng/két", 1, NP + 1, cls);
                weeklyLabels.forEach(function (label) { addTh(tr2, label, 1, 1, cls); });
                addTh(tr2, "Tổng tuần " + (wi + 1), 1, 1, cls + " tot");
            });

            head.appendChild(tr1);
            head.appendChild(tr2);
            attachColumnResize(table, widths);
            body.innerHTML = "";

            var addDayCells = function (r, addCell) {
                for (var d = 1; d <= soNgay; d++) {
                    var arr = r.g.days[d];
                    var sourceDay = r.g.sources[d] || {};
                    var cls = d % 2 === 0 ? "alt" : "";

                    for (var j = 0; j < NP; j++) {
                        var sources = sourceDay[P[j].key] || [];
                        addCell(
                            arr && arr[j] ? r2(arr[j]) : "",
                            cls,
                            {
                                sources: sources,
                                day: d,
                                product: P[j].key
                            }
                        );
                    }
                }
            };

            var addSumCells = function (r, addCell) {
                var ct = r.ct;

                // 1. Chỉ tiêu KPI tháng.
                for (var k = 0; k < NCT; k++) {
                    var raw = ct
                        ? ct.row[CT[k].key]
                        : null;

                    addCell(
                        raw !== null && raw !== undefined
                            ? raw
                            : "",
                        "ctc"
                    );
                }

                addCell(
                    ct ? ct.sumct : "",
                    "ctc tot"
                );

                // 2. Tổng tháng.
                for (var j = 0; j < NP; j++) {
                    addCell(
                        r1(r.sum[j]),
                        "qd"
                    );
                }

                addCell(r1(r.grand), "qd tot");
                addCell(r.pct ? r.pct.dat : "", "pc");

                // 3. Sản lượng trọng điểm.
                addCell(ct ? ct.sumcttd : "", "ctc");
                addCell(r1(r.tdSum), "ctc");
                addCell(r.pct ? r.pct.td : "", "pc");
                addCell(r.focusName || "", "ctc");
            };

            var addWeeklyCells = function (weekly, addCell) {
                weekly.forEach(function (values, wi) {
                    var cls = wi % 2 === 0 ? "qd" : "alt";
                    var sum = 0;
                    values.forEach(function (value) {
                        addCell(r1(value), cls);
                        sum += value;
                    });
                    // Sum unrounded quantities, just like the existing monthly totals.
                    addCell(r1(sum), cls + " tot");
                });
            };

            list.forEach(function (r, index) {
                var rec = r.rec;
                var row = doc.createElement("tr");

                function addCell(value, cls, meta) {
                    var td = doc.createElement("td");

                    td.textContent =
                        value === null || value === undefined
                            ? ""
                            : String(value);

                    if (cls) td.className = cls;

                    if (meta && meta.sources && meta.sources.length) {
                        var sourceKeys = meta.sources.map(function (item) {
                            return item.source.key;
                        });
                        td.setAttribute("data-daily-sources", JSON.stringify(sourceKeys));
                        td.setAttribute("data-daily-day", meta.day);
                        td.setAttribute("data-daily-product", meta.product);
                        td.setAttribute("data-export-value", value || "");

                        if (editor.active) {
                            td.classList.add("daily-editable");
                            if (meta.sources.length === 1) {
                                var input = doc.createElement("input");
                                input.type = "number";
                                input.min = "0";
                                input.step = "1";
                                input.value = meta.sources[0].source.sold;
                                input.setAttribute("data-daily-source", meta.sources[0].source.key);
                                input.style.cssText = "width:100%;box-sizing:border-box;text-align:right";
                                td.textContent = "";
                                td.appendChild(input);
                            } else {
                                td.setAttribute("data-daily-detail", JSON.stringify(sourceKeys));
                                td.title = "Bấm để sửa từng bản ghi nguồn";
                                td.textContent = (value || "") + " ✎";
                            }
                        }
                    }

                    row.appendChild(td);
                }

                var tlTf =
                    lookupTF[rec.makhuvuc] ||
                    lookupTL[rec.makhuvuc] ||
                    rec.hotenquanly ||
                    "";

                addCell(index + 1, "info");
                addCell(rec.dms, "info");
                addCell(rec.thitruong, "info");
                addCell(tlTf, "info");

                addCell(
                    rec.hotenNVTT || rec.hoten,
                    "info nm"
                );

                addCell(
                    rec.sohoso != null
                        ? rec.sohoso
                        : rec.manhanvien,
                    "info"
                );

                addCell(rec.loaihinh, "info");
                addCell(rec.tendiemban, "info");
                addCell(rec.sonha, "info");
                addCell(rec.duong, "info");
                addCell(rec.huyen, "info");
                addCell(rec.tenthitruong, "info");

                if (self.summaryFirst) {
                    addSumCells(r, addCell);
                    addDayCells(r, addCell);
                } else {
                    addDayCells(r, addCell);
                    addSumCells(r, addCell);
                }
                addWeeklyCells(r.g.weekly, addCell);

                row.setAttribute("data-report-province", rec.tenthitruong || rec.thitruong || "" );
                row.setAttribute("data-province-columns", "12" );
                body.appendChild(row);
            });

            var totalRow = doc.createElement("tr");
            totalRow.className = "total-row";

            function addTotal(value, cls, colSpan) {
                var td = doc.createElement("td");

                td.textContent =
                    value === null || value === undefined
                        ? ""
                        : String(value);

                if (cls) td.className = cls;
                if (colSpan) td.colSpan = colSpan;

                totalRow.appendChild(td);
            }

            var addDayTotals = function () {
                for (var d = 1; d <= soNgay; d++) {
                    for (var j = 0; j < NP; j++) {
                        addTotal(
                            dayTot[d][j] ? r2(dayTot[d][j]) : ""
                        );
                    }
                }
            };

            var addSumTotals = function () {
                for (var k = 0; k < NCT; k++) {
                    addTotal(ctTot[k] || "");
                }

                addTotal(ctSumTot || "");

                for (var j = 0; j < NP; j++) {
                    addTotal(
                        r1(totalSum[j])
                    );
                }

                addTotal(r1(grandTotal));
                addTotal(pct(grandTotal, ctSumTot));

                addTotal(ctTdTot || "");
                addTotal(r1(totalTd));
                addTotal(pct(totalTd, ctTdTot));
                addTotal("");
            };

            addTotal("Tổng cộng", "label", 12);

            if (self.summaryFirst) {
                addSumTotals();
                addDayTotals();
            } else {
                addDayTotals();
                addSumTotals();
            }
            addWeeklyCells(weeklyTotals, addTotal);

            body.appendChild(totalRow);
            bindEditorCells();
            setEditorButtons();
        };

        var tries = 0;

        var timer = setInterval(function () {
            var ready = false;

            try {
                ready =
                    win.document.readyState !== "loading" &&
                    win.document.getElementById("tblData");
            } catch (e) {}

            if (ready) {
                clearInterval(timer);

                try {
                    draw();
                } catch (err) {
                    console.error(err);

                    NUT.alert(
                        "Lỗi vẽ báo cáo: " + err.message,
                        "yellow"
                    );
                }
            } else if (++tries > 100) {
                clearInterval(timer);

                NUT.alert(
                    "Không mở được template " +
                    "DailySanLuongReport.html " +
                    "(kiểm tra tên file/đường dẫn)",
                    "yellow"
                );
            }
        }, 100);
    }
};
