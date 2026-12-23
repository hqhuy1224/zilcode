// Nhân bản bảng lương, luôn kèm toàn bộ mức lương và phụ cấp (menu tab Bảng lương)
// Chỉ bảng lương đã chốt mới được nhân bản
var CloneBangLuong = {
  TABLE: { bangluong: 1442, mucluong: 1468, phucap: 1469 },
  KEY: { bangluong: "idbangluong", mucluong: "idmucluong", phucap: "idphucap" },
  LINK: "idbangluong",
  PARENT: "idbangluongcha",
  CHOT: "chot",
  CHUNK: 200, // số dòng mỗi lần insert
  TIMEOUT: 60000,
  busy: false,

  run: function (data) {
    var me = this;
    var records = (data && data.records) || [];
    if (records.length !== 1) {
      NUT.notify("Vui lòng chọn 1 bảng lương cần nhân bản.", "yellow");
      return;
    }
    if (me.busy) return;
    me.conf = data.config;
    me.loadSource(records[0][me.KEY.bangluong]).then(function (src) {
      if (!me.isChot(src.row)) {
        NUT.notify("Bảng lương \"" + me.esc(src.row.tenbangluong) + "\" chưa được chốt nên không thể nhân bản. Vui lòng tích Chốt và lưu lại trước.", "yellow");
        return;
      }
      me.openForm(src);
    }).catch(function (err) {
      NUT.notify("Không tải được dữ liệu bảng lương đã chọn: " + me.msg(err), "red");
    });
  },

  // CSDL có thể trả về true/false, 1/0 hoặc chuỗi; trống coi như chưa chốt
  isChot: function (row) {
    return /^(true|t|1)$/i.test(String(row[this.CHOT]).trim());
  },

  // Đọc lại từ CSDL, không dùng dữ liệu đang hiển thị trên lưới
  loadSource: function (id) {
    var me = this, where = [me.LINK, "=", id];
    return Promise.all([
      me.select(me.TABLE.bangluong, [me.KEY.bangluong, "=", id]),
      me.select(me.TABLE.mucluong, where, me.KEY.mucluong),
      me.select(me.TABLE.phucap, where, me.KEY.phucap)
    ]).then(function (r) {
      if (!r[0].length) throw new Error("Bảng lương (ID " + id + ") không còn tồn tại.");
      return { row: r[0][0], mucluong: r[1], phucap: r[2] };
    });
  },

  openForm: function (src) {
    var me = this, b = src.row;
    var chaTu = me.isoDate(b.tungay), chaDen = me.isoDate(b.denngay);
    // Từ ngày mặc định = ngày kế tiếp Đến ngày của bảng cha (để 2 bảng không trùng ngày), người dùng sửa được
    var tuMacDinh = chaDen ? me.addDays(chaDen, 1) : "";
    var icon = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>';
    var html = me.css() +
      '<div class="cbl">' +
        // Bảng gốc
        '<div class="cbl-goc">' +
          '<div class="cbl-goc-icon">' + icon + "</div>" +
          "<div>" +
            '<div class="cbl-goc-nhan">Bảng lương gốc</div>' +
            '<div class="cbl-goc-ten">' + me.esc(b.tenbangluong) + "<span>ID " + me.esc(b[me.KEY.bangluong]) + "</span></div>" +
            '<div class="cbl-goc-meta">' + me.esc((me.vnDate(chaTu) || "…") + " – " + (me.vnDate(chaDen) || "…")) + "</div>" +
          "</div>" +
        "</div>" +

        // Bảng mới
        '<div class="cbl-truong">' +
          '<label for="cbl_ten">Tên bảng lương mới <b>*</b></label>' +
          '<input id="cbl_ten" value="" placeholder="Nhập tên khác tên bảng gốc" autocomplete="off">' +
        "</div>" +
        '<div class="cbl-hang">' +
          '<div class="cbl-truong">' +
            '<label for="cbl_tu">Từ ngày <b>*</b></label>' +
            '<input id="cbl_tu" type="date" value="' + me.esc(tuMacDinh) + '">' +
            (tuMacDinh ? '<div class="cbl-goiy">Gợi ý: ngày sau khi bảng gốc kết thúc</div>' : "") +
          "</div>" +
          '<div class="cbl-truong">' +
            '<label for="cbl_den">Đến ngày <b>*</b></label>' +
            '<input id="cbl_den" type="date" value="">' +
          "</div>" +
        "</div>" +

        '<div class="cbl-kem">Chép kèm<span>✓ Mức lương · ' + src.mucluong.length + "</span><span>✓ Phụ cấp · " + src.phucap.length + "</span></div>" +
        '<div id="cbl_loi" class="cbl-loi" role="alert"></div>' +
      "</div>";

    NUT.openDialog({
      title: "Nhân bản bảng lương",
      width: 620,
      height: 490,
      div: html,
      actions: {
        "Nhân bản": function () { me.submit(src); },
        "Đóng": function () { NUT.closeDialog(); }
      }
    });

    // Chờ popup mở xong mới đặt con trỏ được
    setTimeout(function () {
      var el = document.getElementById("cbl_ten");
      if (!el) return;
      el.focus();
      ["cbl_ten", "cbl_tu", "cbl_den"].forEach(function (id) {
        var o = document.getElementById(id);
        if (!o) return;
        o.addEventListener("input", function () { me.showError(""); });
        o.addEventListener("keydown", function (e) {
          if (e.key !== "Enter") return;
          e.preventDefault();
          me.submit(src);
        });
      });
    }, 500);
  },

  // Giao diện form
  css: function () {
    return "<style>" +
      ".w2ui-popup:has(.cbl) .w2ui-popup-body{background:#fff}" +
      ".w2ui-popup:has(.cbl) .w2ui-popup-buttons .w2ui-btn{min-width:96px;height:34px;padding:0 16px;border-radius:8px;font-weight:600}" +
      ".w2ui-popup:has(.cbl) .w2ui-popup-buttons .w2ui-btn:first-child{border-color:#4f46e5;background:#4f46e5;color:#fff}" +
      ".w2ui-popup:has(.cbl) .w2ui-popup-buttons .w2ui-btn:first-child:hover{border-color:#4338ca;background:#4338ca}" +
      ".cbl{padding:18px 22px 4px;font:14px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#1f2937}.cbl *{box-sizing:border-box}" +
      ".cbl-goc{display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid #e0e7ff;border-radius:12px;background:linear-gradient(135deg,#f8fafc,#eef2ff)}" +
      ".cbl-goc-icon{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:10px;background:#4f46e5;color:#fff}" +
      ".cbl-goc-nhan{font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#6b7280}" +
      ".cbl-goc-ten{margin:1px 0 2px;font-size:15px;font-weight:700;color:#111827}" +
      ".cbl-goc-ten span{margin-left:8px;padding:1px 8px;border-radius:999px;background:#e0e7ff;color:#4338ca;font-size:11.5px;font-weight:600;vertical-align:1px}" +
      ".cbl-goc-meta{font-size:12.5px;color:#4b5563;font-variant-numeric:tabular-nums}" +
      ".cbl-truong{margin-top:16px}.cbl-truong label{display:block;margin-bottom:6px;font-size:13px;font-weight:600;color:#374151}.cbl-truong label b{color:#dc2626}" +
      ".cbl input{width:100%;height:38px;padding:0 12px;border:1px solid #d1d5db;border-radius:8px;background:#fff;font:inherit;color:#111827;transition:border-color .15s,box-shadow .15s}" +
      ".cbl input::placeholder{color:#9ca3af}.cbl input:focus{outline:none;border-color:#6366f1;box-shadow:0 0 0 3px rgba(99,102,241,.18)}" +
      ".cbl input.cbl-sai{border-color:#dc2626;box-shadow:0 0 0 3px rgba(220,38,38,.12)}" +
      ".cbl-hang{display:grid;grid-template-columns:1fr 1fr;gap:14px}.cbl-goiy{margin-top:5px;font-size:11.5px;color:#6b7280}" +
      ".cbl-kem{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:16px;font-size:12.5px;color:#6b7280}" +
      ".cbl-kem span{padding:3px 10px;border-radius:999px;background:#ecfdf5;color:#047857;font-weight:600}" +
      ".cbl-loi{display:flex;justify-content:center;align-items:center;gap:6px;width:fit-content;max-width:100%;min-height:34px;margin:14px auto 0;padding:7px 16px;border:1px solid #fecaca;border-radius:999px;background:#fef2f2;color:#b91c1c;font-size:13px;font-weight:500;text-align:center}" +
      ".cbl-loi:not(:empty)::before{content:'⚠'}.cbl-loi:empty{visibility:hidden}" +
      "@media (max-width:480px){.cbl{padding:14px 14px 4px}.cbl-hang{grid-template-columns:1fr;gap:0}}" +
      "</style>";
  },

  // Hiện lỗi (giữa form) và tô đỏ ô cần sửa (id), text rỗng thì xoá lỗi
  showError: function (text, id) {
    var box = document.getElementById("cbl_loi");
    if (box) box.textContent = text || "";
    ["cbl_ten", "cbl_tu", "cbl_den"].forEach(function (k) {
      var o = document.getElementById(k);
      if (o) o.classList.toggle("cbl-sai", !!text && k === id);
    });
    var el = id && document.getElementById(id);
    if (text && el) el.focus();
  },

  sameName: function (a, b) {
    var n = function (s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().toLowerCase(); };
    return n(a) === n(b);
  },

  submit: function (src) {
    var me = this, b = src.row;
    if (me.busy) return;
    me.showError("");
    var val = function (id) { var o = document.getElementById(id); return o ? o.value.replace(/\s+/g, " ").trim() : ""; };
    var ten = val("cbl_ten"), tu = val("cbl_tu"), den = val("cbl_den");
    if (!ten) return me.showError("Vui lòng nhập tên bảng lương mới.", "cbl_ten");
    if (me.sameName(ten, b.tenbangluong)) return me.showError("Tên bảng lương mới phải khác tên bảng lương cũ.", "cbl_ten");
    if (!tu) return me.showError("Vui lòng nhập Từ ngày.", "cbl_tu");
    if (!den) return me.showError("Vui lòng nhập Đến ngày.", "cbl_den");
    if (den <= tu) return me.showError("Đến ngày phải sau Từ ngày.", "cbl_den");
    me.execute(src, { ten: ten, tu: tu, den: den });
  },

  // Lỗi giữa chừng thì xoá phần vừa tạo, bảng cũ không bị đụng tới
  execute: function (src, opt) {
    var me = this, b = src.row, newId = null;
    var ml = src.mucluong, pc = src.phucap;
    me.busy = true;
    me.lock(true);

    var head = me.omit(b, me.KEY.bangluong);
    head.tenbangluong = opt.ten;
    head.tungay = opt.tu;
    head.denngay = opt.den;
    head[me.PARENT] = b[me.KEY.bangluong];
    // Bảng mới luôn ở trạng thái chưa chốt (giữ đúng kiểu dữ liệu của cột)
    head[me.CHOT] = String(b[me.CHOT]).trim() === "1" ? 0 : false;

    var finish = function () {
      me.busy = false;
      me.lock(false);
    };

    me.insert(me.TABLE.bangluong, [head]).then(function (ids) {
      newId = ids && ids[0];
      if (newId == null) throw new Error("Máy chủ không trả về ID bảng lương mới.");
      return me.insertChildren("mucluong", ml, newId);
    }).then(function () {
      return me.insertChildren("phucap", pc, newId);
    }).then(function () {
      finish();
      NUT.closeDialog();
      NUT.notify("Nhân bản thành công: đã tạo bảng lương \"" + opt.ten + "\" (ID " + newId + ", " +
        me.vnDate(opt.tu) + " – " + me.vnDate(opt.den) + ") từ bảng ID " + b[me.KEY.bangluong] +
        ", kèm " + ml.length + " mức lương và " + pc.length + " phụ cấp.", "lime");
      me.reloadGrid();
    }).catch(function (err) {
      var fail = function (extra) {
        finish();
        var why = me.msg(err) || "Lỗi không xác định";
        if (!/[.!?]$/.test(why)) why += ".";
        NUT.notify("Nhân bản không thành công: " + why + (extra || ""), "red");
      };
      if (newId == null) return fail();
      me.rollback(newId).then(function () {
        fail(" Đã huỷ bảng lương vừa tạo, dữ liệu cũ không thay đổi.");
      }).catch(function (e2) {
        fail(" Không xoá được bảng lương vừa tạo (ID " + newId + "): " + me.msg(e2) + ". Vui lòng xoá thủ công.");
      });
    });
  },

  rollback: function (newId) {
    var me = this, w = [me.LINK, "=", newId];
    return me.remove(me.TABLE.phucap, w)
      .then(function () { return me.remove(me.TABLE.mucluong, w); })
      .then(function () { return me.remove(me.TABLE.bangluong, [me.KEY.bangluong, "=", newId]); });
  },

  // Chép dòng con sang bảng lương mới, khoá chính để CSDL tự tăng
  insertChildren: function (name, rows, newId) {
    var me = this, p = Promise.resolve();
    var data = rows.map(function (row) {
      var r = me.omit(row, me.KEY[name]);
      r[me.LINK] = newId;
      return r;
    });
    var send = function (part) {
      p = p.then(function () { return me.insert(me.TABLE[name], part); });
    };
    for (var i = 0; i < data.length; i += me.CHUNK) send(data.slice(i, i + me.CHUNK));
    return p;
  },

  reloadGrid: function () {
    try {
      var grid = this.conf && NUT.w2ui["grid_" + this.conf.tabid];
      if (grid) grid.reload();
    } catch (e) { /* bỏ qua */ }
  },

  lock: function (on) {
    try {
      if (on) NUT.w2popup.lock("Đang nhân bản bảng lương...", true);
      else NUT.w2popup.unlock();
    } catch (e) { /* bỏ qua */ }
  },

  // NUT.ds lấy onerror ngay lúc gọi: thay tạm để bắt lỗi của riêng request này rồi trả lại
  call: function (method, p) {
    var me = this;
    return new Promise(function (resolve, reject) {
      var fail = function (e) {
        clearTimeout(timer);
        reject(e instanceof Error ? e : new Error(me.msg(e)));
      };
      var timer = setTimeout(function () {
        reject(new Error("Máy chủ không phản hồi, vui lòng thử lại."));
      }, me.TIMEOUT);
      var orig = NUT.ds.onerror;
      NUT.ds.onerror = fail;
      try {
        NUT.ds[method](p, function (res) {
          clearTimeout(timer);
          if (res && res.success === false) reject(new Error(me.msg(res.error) || "Máy chủ báo lỗi."));
          else resolve(res ? res.result : null);
        });
      } catch (e) {
        fail(e);
      } finally {
        NUT.ds.onerror = orig;
      }
    });
  },

  url: function (tableId) { return NUT.tables[tableId].urledit; },
  select: function (tableId, where, orderby) {
    var p = { url: this.url(tableId), where: where, limit: 100000 };
    if (orderby) p.orderby = orderby;
    return this.call("select", p).then(function (r) { return r || []; });
  },
  insert: function (tableId, rows) {
    return this.call("insert", { url: this.url(tableId), data: rows, returnid: true });
  },
  remove: function (tableId, where) {
    return this.call("delete", { url: this.url(tableId), where: where });
  },

  // Ngày dạng yyyy-mm-dd (ngày có múi giờ thì đổi về giờ máy)
  pad: function (x) { return (x < 10 ? "0" : "") + x; },
  fmtDate: function (d) { return d.getFullYear() + "-" + this.pad(d.getMonth() + 1) + "-" + this.pad(d.getDate()); },
  isoDate: function (v) {
    if (!v) return "";
    var s = String(v);
    if (/T.*(Z|[+-]\d\d:?\d\d)$/i.test(s)) { var d = new Date(s); if (!isNaN(d)) return this.fmtDate(d); }
    return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.substring(0, 10) : "";
  },
  addDays: function (iso, n) {
    var a = iso.split("-").map(Number);
    return this.fmtDate(new Date(a[0], a[1] - 1, a[2] + n));
  },
  vnDate: function (iso) { return iso ? iso.replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3/$2/$1") : ""; },

  omit: function (o, key) {
    var r = {};
    for (var k in o) if (o.hasOwnProperty(k) && k !== key) r[k] = o[k];
    return r;
  },
  msg: function (e) {
    if (!e) return "";
    if (typeof e === "string") {
      try {
        var j = JSON.parse(e);
        return j.error || j.message || e;
      } catch (x) { return e; }
    }
    if (e.message) return e.message;
    if (e.type === "error") return "Mất kết nối tới máy chủ.";
    return String(e);
  },
  esc: function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
};