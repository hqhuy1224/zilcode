// Phiếu lương nhân viên: thu nhập, khấu trừ tính theo công thức;
var HrmsBaoCaoPhieuLuongNV = {
	SERVICE_ID: 3,
	EMP: function () { return String(n$.user.tag || "").trim(); },
	url: null,
	cacLan: [],
	TIEU_DE_POPUP: 4,
	RONG: 640,   // chiều ngang phiếu 

	THU: [["luongcoban", "Lương cơ bản"], ["pcthamnien", "Phụ cấp thâm niên"], ["pcxangxe", "Phụ cấp xăng xe"],
		["pctrangdiem", "Phụ cấp trang điểm"], ["pcdienthoai", "Phụ cấp điện thoại"], ["pckhuvuc", "Phụ cấp khu vực"],
		["kpi1", "KPI 1"], ["kpi2", "KPI 2"], ["kpi3", "KPI 3"], ["sinhnhat", "Sinh nhật"],
		["letet", "Ngày lễ"], ["hotroluong", "Hỗ trợ"]],
	THU_TRONG: [["luongcoban", "Lương cơ bản"], ["phucap", "Phụ cấp"], ["kpi1", "KPI 1"], ["kpi2", "KPI 2"], ["kpi3", "KPI 3"], ["letet", "Ngày lễ"], ["sinhnhat", "Sinh nhật"]],
	TRU: [["bhxh", "BHXH"], ["congdoan", "Công đoàn"], ["thuetncn", "Thuế TNCN"], ["phatsinhgiam", "Phát sinh giảm"]],
	THU_DL: [["phatsinhtang", "Phát sinh tăng"]],

	LUUY: ["Những trường hợp không đóng bảo hiểm (giao khoán, dịch vụ, thử việc, không đủ ngày công,…) và hợp đồng dưới 3 tháng trích trừ 10% thuế TNCN khi tổng thu nhập từ 5.000.000đ.",
		"Chi trả BHYT đối với người lao động chưa đủ công để đóng BHXH."],

	css: function () {
		return '<style>' +
			'.w2ui-popup:has(.hpl-wrap) .w2ui-popup-title,.w2ui-popup:has(.hpl-wrap) .w2ui-popup-title-btns{display:none!important}.w2ui-popup:has(.hpl-wrap) .w2ui-box,.w2ui-popup:has(.hpl-wrap) .w2ui-popup-body{top:0!important}' +
			'.hpl-ten{display:flex;align-items:center;flex-wrap:wrap;gap:10px;min-width:0;padding:6px 14px;border-radius:10px;background:linear-gradient(135deg,#8b1d1d,#c2410c);color:#fff}.hpl-dong{flex:none;width:36px;height:36px;margin:-2px -6px -2px 0;padding:0;border:0;border-radius:50%;background:none;color:#475569;font:500 30px/36px system-ui;touch-action:manipulation;cursor:pointer;transition:color .18s,transform .18s}.hpl-dong:hover{color:#b91c1c;transform:scale(1.15)}.hpl-dong:focus-visible{outline:2px solid #94a3b8;outline-offset:2px}' +
			'.hpl-vach{height:26px;margin:0 2px 12px;border-radius:8px;background:#eef1f5;animation:hpl-nhay 1s ease-in-out infinite alternate}@keyframes hpl-nhay{to{opacity:.45}}' +
			'.hpl-wrap{--py:5px;padding:10px 12px;height:100%;overflow:auto;box-sizing:border-box}' +
			'.hpl{font:14px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1f2937}' +
			'.hpl-title{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px}' +
			'.hpl-title h2{margin:0;color:#fff!important;font-size:16px;font-weight:700;letter-spacing:.04em}.hpl-title span{flex:none;padding:0 0 0 10px;border-left:1px solid rgba(255,255,255,.55);color:#fff;font-size:14px;font-weight:600;line-height:1.2}' +
			'.hpl-nv{margin:0 2px 10px}.hpl-nv-ten{font-size:17px;font-weight:700;line-height:1.25;color:#111827}.hpl-nv-phu{margin-top:2px;color:#6b7280;font-size:12.5px;line-height:1.3}.hpl-nv-phu b{color:#374151;font-weight:600}' +
			'.hpl-chiso{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:10px}.hpl-chiso>div{padding:6px 10px;background:#f8fafc;border:1px solid #e5e7eb;border-radius:10px;text-align:center}' +
			'.hpl-chiso span{display:block;margin-bottom:2px;color:#6b7280;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hpl-chiso b{font-size:14px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}.hpl-chiso small{color:#6b7280;font-size:11.5px;font-weight:400}' +
			'.hpl-chiso em{display:inline-block;margin-left:6px;padding:0 6px;border-radius:999px;font-size:11.5px;font-style:normal;font-weight:700;line-height:17px;vertical-align:1px}.hpl-chiso em.dat{background:#dcfce7;color:#047857}.hpl-chiso em.gan{background:#fef3c7;color:#b45309}.hpl-chiso em.chua{background:#fee2e2;color:#b91c1c}' +
			'.hpl-bang{background:#fff;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden}' +
			'.hpl-tbl{width:100%;border-collapse:collapse;table-layout:fixed}.hpl-tbl th,.hpl-tbl td{padding:var(--py) 12px;border-bottom:1px solid #f1f5f9;font-weight:400;text-align:left}.hpl-tbl tr>:nth-child(3){border-left:1px solid #e5e7eb}' +
			'.hpl-tbl col:nth-child(odd){width:31%}.hpl-tbl col:nth-child(even){width:19%}' +
			'.hpl-tbl thead th{padding-top:6px;padding-bottom:6px;font-size:12px;font-weight:700;text-align:center;letter-spacing:.02em;border-bottom:1px solid #e5e7eb}.hpl-tbl th.thu{background:#ecfdf5;color:#047857}.hpl-tbl th.tru{background:#fef2f2;color:#b91c1c}' +
			'.hpl-tbl td.s{text-align:right;white-space:nowrap;font-weight:600;font-variant-numeric:tabular-nums}.hpl-tbl td.z{color:#b6c0cc;font-weight:400}.hpl-tbl td.trong{border-bottom:0}' +
			'.hpl-tbl tfoot td{background:#f8fafc;font-weight:700;border-top:1px solid #e5e7eb;border-bottom:0}.hpl-tbl tfoot td.thu{color:#047857}.hpl-tbl tfoot td.tru{color:#b91c1c}' +
			'.hpl-tbl td.net{padding:0;border:0;white-space:normal}.hpl-net{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:7px 12px;background:linear-gradient(135deg,#047857,#059669);color:#fff}' +
			'.hpl-net span{font-weight:700;letter-spacing:.03em}.hpl-net b{flex:none;font-size:18px;font-weight:700;line-height:1.15;font-variant-numeric:tabular-nums}' +
			'.hpl-ct{margin-top:8px;padding:0 4px;font-size:12.5px;line-height:1.45;color:#374151}.hpl-ct div{display:flex;gap:6px}.hpl-ct div>span:first-child{flex:none;min-width:68px;color:#6b7280}.hpl-ct b{font-variant-numeric:tabular-nums}' +
			'.hpl-luuy{margin-top:8px;padding:6px 4px 0;border-top:1px dashed #e5e7eb;color:#6b7280;font-size:11.5px;line-height:1.35}.hpl-luuy b{color:#9a3412}.hpl-luuy div{display:flex;gap:4px}.hpl-luuy div span{flex:none}.hpl-sn{color:#b91c1c;font-size:10px;font-weight:600}' +
			'.hpl-kyw{position:relative;display:inline-flex;align-items:center}.hpl-ky{min-width:118px;margin:0;padding:0 18px 0 0;border:0;background:transparent url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2710%27 height=%276%27%3E%3Cpath d=%27M0 0l5 6 5-6z%27 fill=%27%23fff%27/%3E%3C/svg%3E") no-repeat right center;color:#fff;font:inherit;font-weight:600;text-align:left;white-space:nowrap;cursor:pointer}.hpl-ky:focus-visible{outline:2px solid #fff;outline-offset:3px}' +
			'.hpl-lich{position:absolute;top:calc(100% + 10px);left:0;z-index:20;width:236px;box-sizing:border-box;padding:8px;background:#fff;border:1px solid #e5e7eb;border-radius:12px;box-shadow:0 12px 32px rgba(15,23,42,.2);color:#1f2937;font:13px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}.hpl-lich[hidden]{display:none}' +
			'.hpl-lich button{margin:0;padding:0;border:0;border-radius:8px;background:none;color:inherit;font:inherit;cursor:pointer}.hpl-lich button:disabled{color:#cbd5e1;cursor:default}.hpl-lich button:focus-visible{outline:2px solid #c2410c;outline-offset:1px}' +
			'.hpl-lich-dau{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}.hpl-lich-dau b{font-size:14px;font-weight:700}.hpl-lich-dau button{width:30px;height:30px;font-size:18px;line-height:30px}.hpl-lich-dau button:hover:not(:disabled){background:#f1f5f9}' +
			'.hpl-lich-luoi{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}.hpl-lich-luoi button{height:34px;font-weight:600}.hpl-lich-luoi button:hover:not(:disabled){background:#fef2f2;color:#b91c1c}.hpl-lich-luoi button.dang,.hpl-lich-luoi button.dang:hover{background:linear-gradient(135deg,#8b1d1d,#c2410c);color:#fff}' +
			'.hpl.dang-tai .hpl-bang,.hpl.dang-tai .hpl-chiso,.hpl.dang-tai .hpl-ct{opacity:.45;transition:opacity .15s}' +
			'.hpl-gc td{border-top:1px solid #e5e7eb;border-bottom:0;background:#fcfcfd;font-size:12.5px}.hpl-tbl .hpl-gc td+td{border-left:1px solid #e5e7eb}.hpl-gc div{display:flex;align-items:flex-start;gap:6px;min-width:0}.hpl-gc td.trongc{opacity:.55}.hpl-gc i{flex:none;font-style:normal;color:#6b7280}' +
			'.hpl-gc em{flex:1 1 auto;min-width:0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;white-space:normal;word-break:break-word;font-style:normal;font-weight:600}.hpl-gc em.thu{color:#047857}.hpl-gc em.tru{color:#b91c1c}' +
			'.hpl-ct .gc{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;word-break:break-word}' +
			'.hpl-canh{margin-top:10px;padding:6px 10px;border-radius:8px;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;font-size:12.5px;line-height:1.4}' +
			'@media (max-width:480px){.hpl-wrap{padding:8px}.hpl{font-size:12.5px}.hpl-tbl col:nth-child(odd){width:31%!important}.hpl-tbl col:nth-child(even){width:19%!important}.hpl-ky{min-width:104px}.hpl-lich{width:216px}.hpl-tbl th,.hpl-tbl td{padding-left:5px;padding-right:5px;font-size:12px}.hpl-tbl thead .m{display:none}.hpl-tbl thead th{font-size:11px}' +
			'.hpl-title{margin-bottom:8px}.hpl-ten{padding:5px 12px}.hpl-title h2{font-size:15px}.hpl-title span,.hpl-ky{font-size:12.5px}.hpl-nv{margin-bottom:8px}.hpl-nv-ten{font-size:15px}.hpl-nv-phu{font-size:11.5px}' +
			'.hpl-chiso{gap:5px;margin-bottom:8px}.hpl-chiso>div{padding:5px 7px}.hpl-chiso span{font-size:10.5px}.hpl-chiso b{font-size:12.5px;white-space:normal}.hpl-chiso em{display:table;margin:2px auto 0}' +
			'.hpl-net{padding:7px 8px}.hpl-net b{font-size:16px}.hpl-ct{font-size:11.5px}.hpl-ct div>span:first-child{min-width:58px}.hpl-luuy{margin-top:6px;font-size:11px}.hpl-canh{margin-top:6px;font-size:11.5px}}' +
			'@media (min-width:380px) and (max-width:480px){.hpl-tbl td{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}' +
			'.hpl-gon.hpl-wrap{padding:6px 10px}.hpl-gon .hpl{line-height:1.2}.hpl-gon .hpl-title{margin-bottom:6px}.hpl-gon .hpl-ten{padding:4px 12px}.hpl-gon .hpl-title h2{font-size:15px}.hpl-gon .hpl-title span,.hpl-gon .hpl-ky{font-size:12.5px}.hpl-gon .hpl-dong{width:32px;height:32px;font-size:26px;line-height:32px}' +
			'.hpl-gon .hpl-nv{margin-bottom:6px}.hpl-gon .hpl-nv-ten{font-size:15px}.hpl-gon .hpl-chiso{margin-bottom:6px}.hpl-gon .hpl-chiso>div{padding:3px 8px}.hpl-gon .hpl-tbl thead th{padding-top:3px;padding-bottom:3px}' +
			'.hpl-gon .hpl-net{padding:5px 10px}.hpl-gon .hpl-net b{font-size:16px}.hpl-gon .hpl-ct{margin-top:4px;line-height:1.3}.hpl-gon .hpl-luuy{margin-top:4px;padding-top:4px;line-height:1.25}.hpl-gon .hpl-canh{margin-top:5px;padding:3px 8px;font-size:11.5px;line-height:1.2}' +
			'</style>';
	},

	bangChu: function (num) {
		num = Math.round(Math.abs(Number(num) || 0));
		if (window.num2vnword && num2vnword.convert) return num2vnword.convert(num);
		var so = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
		var doc3 = function (n, full) {
			var t = Math.floor(n / 100), c = Math.floor(n % 100 / 10), d = n % 10, s = [];
			if (full || t) s.push(so[t] + " trăm");
			if (c > 1) { s.push(so[c] + " mươi"); if (d == 1) s.push("mốt"); else if (d == 5) s.push("lăm"); else if (d) s.push(so[d]); }
			else if (c == 1) { s.push("mười"); if (d == 5) s.push("lăm"); else if (d) s.push(so[d]); }
			else if (d) { if (full || t) s.push("lẻ"); s.push(so[d]); }
			return s.join(" ");
		};
		if (!num) return "không";
		var dv = ["", " nghìn", " triệu", " tỷ"], parts = [], i = 0;
		while (num > 0) { var g = num % 1000; num = Math.floor(num / 1000); if (g) parts.unshift(doc3(g, num > 0) + dv[i % 4] + (i >= 4 && i % 4 == 0 ? " tỷ" : "")); i++; }
		return parts.join(" ").replace(/\s+/g, " ").trim();
	},

	run: async function () {
		var me = HrmsBaoCaoPhieuLuongNV, ma = me.EMP();
		if (!ma) { NUT.notify("Tài khoản " + n$.user.username + " chưa được gán mã nhân viên (Tag).", "yellow"); return; }
		me.url = NUT.services[me.SERVICE_ID].url;
		var luot = me.luotMo = (me.luotMo || 0) + 1;
		me.moKhungCho();
		var cu = me.phieuTruoc && me.phieuTruoc.ma === ma ? me.phieuTruoc : null;
		if (cu) me.show(cu.rec, cu.hoTen, cu.kq);
		var nen = me.docNen(ma), hoTen = new Promise(function (ok) { me.layHoTen(ma, ok); });
		var res = await me.taiDiLuong(ma);
		if (res === null) { if (luot === me.luotMo && me.khungPhieu()) NUT.w2popup.close(); NUT.notify("Không đọc được dữ liệu lương.", "red"); return; }
		me.dl = { ma: ma, rows: res, nen: nen };
		var kyChon = me.kyGanNhat(res), rec = kyChon ? me.gopKy(res, kyChon) : null, kq;
		if (!rec) {
			var d = new Date();
			rec = { manhanvien: ma, nam: d.getFullYear(), thang: d.getMonth() + 1 };
			me.cacLan = [];
			kq = { thu: me.THU_TRONG.slice(), gt: {}, tru: {}, k: { k1: 0, k2: 0, k3: 0, k4: 0, k5: 0, k6: 0 }, canh: ["Chưa có phiếu lương được phép xem."] };
		} else {
			try { kq = await me.tinhLuong(ma, rec, nen); } catch (e) { kq = { loi: e && e.message || String(e) }; }
		}
		hoTen = await hoTen;
		if (luot !== me.luotMo) return;
		me.dl.hoTen = hoTen;
		var dau = JSON.stringify([rec, hoTen, kq, me.dsKy(res)]);
		if (me.khungPhieu() && !(cu && cu.dau === dau)) me.show(rec, hoTen, kq);
		me.phieuTruoc = kq.loi ? null : { ma: ma, rec: rec, hoTen: hoTen, kq: kq, dau: dau };
	},

	// Mỗi lần đổi tháng đều đọc lại từ server
	xemKy: async function (ky) {
		var me = HrmsBaoCaoPhieuLuongNV, dl = me.dl;
		ky = Number(ky);
		if (!dl || !ky) return;
		var luot = me.luotMo = (me.luotMo || 0) + 1, khung = me.khungPhieu(), kq, rec;
		if (khung) khung.classList.add("dang-tai");
		dl.nen = me.docNen(dl.ma);
		var t0 = (ky - 1) % 12 + 1, tinhP = me.tinhLuong(dl.ma, { nam: (ky - t0) / 12, thang: t0 }, dl.nen)
			.then(function (x) { return x; }, function (e) { return { loi: e && e.message || String(e) }; });
		var rows = await me.taiDiLuong(dl.ma);
		if (luot !== me.luotMo || !me.khungPhieu()) return;
		if (rows === null) { me.khungPhieu().classList.remove("dang-tai"); NUT.notify("Không đọc được dữ liệu lương.", "red"); return; }
		dl.rows = rows;
		rec = me.gopKy(rows, ky);
		if (rec) kq = await tinhP;
		else {
			var kyKhac = me.kyGanNhat(rows);
			NUT.notify("Phiếu lương tháng " + ((ky - 1) % 12 + 1) + "/" + Math.floor((ky - 1) / 12) + " hiện không được phép xem.", "yellow");
			if (!kyKhac) { me.khungPhieu().classList.remove("dang-tai"); return; }
			rec = me.gopKy(rows, kyKhac);
			try { kq = await me.tinhLuong(dl.ma, rec, dl.nen); } catch (e) { kq = { loi: e && e.message || String(e) }; }
		}
		if (luot !== me.luotMo || !me.khungPhieu()) return;
		me.cacLan = rec._lan || [];
		me.show(rec, dl.hoTen, kq);
	},

	// Chỉ giữ dòng đã chốt và chưa khóa; lỗi trả null
	taiDiLuong: async function (ma) {
		var me = HrmsBaoCaoPhieuLuongNV;
		var res = await me.sel("diluong", { limit: 1000, where: ["manhanvien", "=", ma], orderby: "nam desc,thang desc" });
		return res === null ? null : res.filter(function (r) { return me.daChot(r.chot) && !me.daChot(r.khoa); });
	},

	// Lịch tháng: chỉ bấm được tháng đã chốt và chưa khóa
	moLich: function (btn) {
		var me = HrmsBaoCaoPhieuLuongNV, lich = btn.nextElementSibling;
		if (!lich || !me.dl) return;
		if (!lich.hidden) return me.dongLich();
		var ky = Number(btn.getAttribute("data-ky")), t = (ky - 1) % 12 + 1;
		var nam = (ky - t) / 12;
		me.veLich(lich, nam, ky);
		lich.hidden = false;
		me.taiDiLuong(me.dl.ma).then(function (rows) {
			if (!rows || lich.hidden || !lich.isConnected) return;
			me.dl.rows = rows;
			var b = lich.querySelector(".hpl-lich-dau b"), namDang = b ? Number(b.textContent.replace(/\D/g, "")) || nam : nam;
			me.veLich(lich, namDang, ky);
		});
		btn.setAttribute("aria-expanded", "true");
		var nut = lich.querySelector(".dang") || lich.querySelector(".hpl-lich-luoi button:not(:disabled)");
		if (nut) nut.focus();
		me.ngoaiLich = function (e) {
			if (e.type === "keydown" ? e.key === "Escape" : !btn.parentNode.contains(e.target)) { me.dongLich(); if (e.type === "keydown") btn.focus(); }
		};
		document.addEventListener("mousedown", me.ngoaiLich, true);
		document.addEventListener("keydown", me.ngoaiLich, true);
	},
	dongLich: function () {
		var me = HrmsBaoCaoPhieuLuongNV, lich = document.querySelector("#w2ui-popup .hpl-lich");
		if (lich) { lich.hidden = true; lich.previousElementSibling.setAttribute("aria-expanded", "false"); }
		if (me.ngoaiLich) { document.removeEventListener("mousedown", me.ngoaiLich, true); document.removeEventListener("keydown", me.ngoaiLich, true); me.ngoaiLich = null; }
	},
	veLich: function (lich, nam, kyXem) {
		var me = HrmsBaoCaoPhieuLuongNV, ds = me.dsKy(me.dl.rows), co = {};
		ds.forEach(function (k) { co[k] = 1; });
		var namTruoc = nam - 1, namSau = nam + 1;
		var o = "";
		for (var t = 1; t <= 12; t++) {
			var k = nam * 12 + t;
			o += '<button type="button"' + (k === kyXem ? ' class="dang" aria-current="true"' : '') + (co[k] ? ' onclick="HrmsBaoCaoPhieuLuongNV.chonKy(' + k + ')"' : ' disabled title="Chưa có phiếu lương"') + '>Th ' + t + '</button>';
		}
		var nutNam = function (y, chu, nhan) {
			return '<button type="button" aria-label="' + nhan + '"' + (y ? ' onclick="HrmsBaoCaoPhieuLuongNV.veLich(this.closest(\'.hpl-lich\'),' + y + ',' + kyXem + ')"' : ' disabled') + '>' + chu + '</button>';
		};
		lich.innerHTML = '<div class="hpl-lich-dau">' + nutNam(namTruoc, "&lsaquo;", "Năm trước") + '<b>Năm ' + nam + '</b>' + nutNam(namSau, "&rsaquo;", "Năm sau") + '</div><div class="hpl-lich-luoi">' + o + '</div>';
	},
	chonKy: function (ky) {
		var me = HrmsBaoCaoPhieuLuongNV;
		me.dongLich();
		me.xemKy(ky);
	},

	daChot: function (v) { return v === true || v === 1 || /^(1|true)$/i.test(String(v == null ? "" : v).trim()); },

	khungPhieu: function () { return document.querySelector("#w2ui-popup .hpl"); },
	moKhungCho: function () {
		var me = HrmsBaoCaoPhieuLuongNV, dong = "";
		for (var i = 0; i < 9; i++) dong += '<div class="hpl-vach"></div>';
		NUT.w2popup.open({
			modal: true,
			speed: 0.12,
			width: Math.min(me.RONG, window.innerWidth - 16),
			height: Math.min(me.caoPhieu || 560, window.innerHeight - 16),
			body: '<div class="hpl-wrap">' + me.css() + '<div class="hpl" role="status">' +
				'<div class="hpl-title"><div class="hpl-ten"><h2>PHIẾU LƯƠNG</h2><span>Đang tải…</span></div>' +
				'<button type="button" class="hpl-dong" aria-label="Đóng" title="Đóng" onclick="NUT.w2popup.close()">&times;</button></div>' + dong + '</div></div>'
		});
	},

	sel: function (bang, o) {
		var me = HrmsBaoCaoPhieuLuongNV;
		var nhay = function (w) {
			if (!Array.isArray(w)) return w;
			if (Array.isArray(w[0])) return w.map(nhay);
			if (String(w[1]).toLowerCase() === "in" && Array.isArray(w[2]))
				return [w[0], w[1], w[2].map(function (v) { return typeof v === "number" ? v : "'" + String(v).replace(/'/g, "''") + "'"; })];
			return w;
		};
		if (o && o.where) o = Object.assign({}, o, { where: nhay(o.where) });
		return new Promise(function (ok) {
			NUT.ds.select(Object.assign({ url: me.url + "data/" + bang }, o), function (r) {
				if (r && r.success) return ok(r.result || []);
				me.loiDoc = bang + ": " + (r && (r.result || r.error) || "lỗi không rõ");
				ok(null);
			});
		});
	},

	// CÔNG THỨC ở mucluong: "ten=biểu thức; ten2=…", ô trống dùng mẫu CONG_THUC. Ô bhxh, congdoan: nv = nhân viên đóng, cty = công ty đóng
	// Hàm: MIN MAX ROUND ABS IF AND OR. Viết "tên(giá)" để ghi rõ giá, vd tiensinhnhat(200000)
	// Biến: luongcoban, luongngay, ngaycong, ngayphep, tyledat, tyletd, thamnien, thangsinh, thang, tongthu, bhxh, khongbhxh, khongcongdoan,
	//   loaihd (1 Không thời hạn, 2 Có thời hạn, 3 Giao khoán, 4 Dịch vụ, 5 Thử việc), pckhongthue, pcbhxh, pc_<mã phụ cấp>,
	//   songuoiphuthuoc, songaynghile, songaylamle, hesole, songayle,
	//   khongbhxh = 1 khi phụ lục hợp đồng (phuluchd) tích Không tham gia BHXH và tháng lương có ngày nằm trong Từ ngày – Đến ngày; hết hạn thì tính như bình thường
	//   khongcongdoan đi theo khongbhxh, TRỪ KHI phụ lục đó tích thêm "Đóng công đoàn" (phuluchd.congdoan): khi đó dongcongdoan = 1, khongcongdoan = 0
	//     và ô congdoan được tính với bhxh = số BHXH lẽ ra phải đóng (vẫn cần đủ điều kiện đóng BH như bình thường)
	//   sothanghd = số tháng của hợp đồng hiệu lực trong tháng (ngày bắt đầu → ngày kết thúc, tính cả 2 đầu, vd 01/05–31/07 = 3, 01/05–30/07 = 2.96);
	//     ngày kết thúc trống thì tính tới ngày hiện tại; 0 = chưa có hợp đồng. Ô thuetncn dùng điều kiện bhxh>0&&sothanghd>=3 cho thuế lũy tiến, sửa số 3 để đổi thời hạn
	BIEN_KPI: { congchuan: "k1", ngaycong: "k2", khoan: "k3", thucdat: "k4", khoantd: "k5", thucdattd: "k6", tacphong: "k7", tyledat: "k8", tyletd: "k9" },
	CONG_CHUAN: 26,
	DIEM_TAC_PHONG: 100,
	MA_PHEP: "KL", MA_LE: "NL",
	// Mẫu ô công thức (dùng khi ô trống; chép vào ô để chỉnh)
	CONG_THUC: {
		// hotroluong: "ngayphep=2" = tối đa 2 ngày phép có lương/tháng, ô trống = không tính
		letet: "tiennghile=luongngay*songaynghile; " +
			"tienlamle=luongngay*songaylamle*hesole; " +
			"thuongle=tienthuongle(200000)*songayle; " +
			"letet=tiennghile+tienlamle+thuongle",
		sinhnhat: "sinhnhat=(bhxh>0&&thangsinh==thang?tiensinhnhat(200000):0)",
		// Cần đủ 12.5 công; mức đóng = lương cơ bản + phụ cấp tích Đóng BHXH
		bhxh: "dongbh=(loaihd==1?1:loaihd==2?1:loaihd==3?0:loaihd==4?0:loaihd==5?0:0); " +
			"mucdong=luongcoban+pcbhxh; " +
			"nv=(dongbh==1&&ngaycong+ngayle>=congtoithieu(12.5)?mucdong*tylenv(10.5%):0); " +
			"cty=(nv>0?mucdong*tylecty(21.5%):0)",
		congdoan: "mucdong=luongcoban+pcbhxh; nv=(bhxh>0?mucdong*tylenv(1%):0); cty=(bhxh>0?mucdong*tylecty(2%):0)",
		tntt: "tongthu-pckhongthue-bhxh-giamtrubanthan-songuoiphuthuoc*giamtrunpt",
		// Có BHXH và hợp đồng từ 3 tháng: lũy tiến 5 bậc; không BHXH hoặc hợp đồng dưới 3 tháng: 10% khi thu nhập chịu thuế từ 5 triệu
		thuetncn: "chiuthue=tongthu-pckhongthue; tntt=chiuthue-bhxh-giamtru(15500000)-songuoiphuthuoc*npt(6200000); " +
			"thuetncn=bhxh>0&&sothanghd>=3?MAX(0,tntt*5%,tntt*10%-500000,tntt*20%-3500000,tntt*30%-9500000,tntt*35%-14500000):(chiuthue<5000000?0:chiuthue*10%)"
	},
	HE_SO_LE: 3,
	LE_THANG: 1,
	THANG_HD_NGAN: 3,   // chỉ dùng cho ô thuetncn cũ chưa có điều kiện hợp đồng (sothanghd/hdngan); ô mới thì sửa trong công thức
	GIAM_TRU_BAN_THAN: 15500000,
	GIAM_TRU_NPT: 6200000,
	DIEN_THOAI: /điện\s*thoại|dien\s*thoai|dienthoai|4g/i,
	AN_CA: /ăn\s*ca|an\s*ca|anca|ăn\s*trưa|an\s*trua/i,
	CONG_TAC: /công\s*tác\s*phí|cong\s*tac\s*phi|congtacphi/i,
	PART_TIME: /part/i,

	tachCau: function (bt) {
		var s = String(bt == null ? "" : bt).trim().replace(/^=/, ""), cau = [], sau = 0, dau = 0;
		for (var i = 0; i < s.length; i++) {
			var c = s.charAt(i);
			if (c === "(") sau++; else if (c === ")") sau--;
			else if (c === ";" && sau <= 0) { cau.push(s.slice(dau, i)); dau = i + 1; }
		}
		cau.push(s.slice(dau));
		return cau.map(function (x) { return x.trim(); }).filter(Boolean);
	},

	ctNguon: function (ma2, muc) {
		var me = HrmsBaoCaoPhieuLuongNV, o = muc && muc[ma2];
		if (!me.oCo(o)) return me.CONG_THUC[ma2];
		// Ô bị cắt cụt (ngoặc không cân, kết thúc bằng toán tử) thì khoản đó chưa áp dụng
		return me.ctCut(o) ? null : o;
	},
	ctCut: function (o) {
		var s = String(o).trim(), sau = 0;
		for (var i = 0; i < s.length; i++) { var c = s.charAt(i); if (c === "(") sau++; else if (c === ")") sau--; }
		return sau !== 0 || /[?:+\-*\/(<>=,;&|]$/.test(s.replace(/;\s*$/, ""));
	},

	tinhKhoi: function (bt, V) {
		var me = HrmsBaoCaoPhieuLuongNV, cau = me.tachCau(bt);
		if (!cau.length) return null;
		var S = Object.assign({}, V), gan = {}, cuoi = null, doi = { nhanvien: "nv", congty: "cty" };
		for (var j = 0; j < cau.length; j++) {
			var m = cau[j].match(/^([a-z_]\w*)\s*=(?!=)([\s\S]*)$/i), ten = m && m[1].toLowerCase();
			if (m && cau.length === 1 && Object.prototype.hasOwnProperty.call(V, ten) && !doi[ten] && ten !== "nv" && ten !== "cty") m = null;
			var v = me.tinhCT1(m ? m[2] : cau[j], S);
			if (v === null) return null;
			if (m) { ten = doi[ten] || ten; S[ten] = v; gan[ten] = 1; }
			cuoi = v;
		}
		return { S: S, gan: gan, cuoi: cuoi };
	},

	tinhCT: function (bt, V) { var r = HrmsBaoCaoPhieuLuongNV.tinhKhoi(bt, V); return r ? r.cuoi : null; },

	tinhCT1: function (bt, V) {
		var me = HrmsBaoCaoPhieuLuongNV, ten = {}, sai = false;
		Object.keys(me.BIEN_KPI).forEach(function (t) { ten[me.BIEN_KPI[t]] = t; });
		bt = String(bt == null ? "" : bt).trim().replace(/^=/, "").replace(/;\s*$/, "").replace(/(\d),(\d+)(?=\s*%)/g, "$1.$2")   // 10,5% → 10.5%
			.replace(/;/g, ",").replace(/\bMath\./gi, "");
		if (!bt) return null;
		bt = bt.replace(/\b([a-z_]\w*)\s*\(/gi, function (s, w) { return /^(min|max|round|if|and|or|abs)$/i.test(w) ? s : "("; });
		bt = bt.replace(/(\d+(?:\.\d+)?)\s*%/g, "($1/100)").replace(/<>/g, "!=").replace(/([^<>=!])=(?!=)/g, "$1==");
		bt = bt.replace(/\b[a-z_]\w*\b/gi, function (w) {
			var t = w.toLowerCase();
			if (/^(min|max|round|if|and|or|abs)$/.test(t)) return "F." + t;
			if (ten[t]) t = ten[t];
			if (Object.prototype.hasOwnProperty.call(V, t)) return "V." + t;
			sai = true; return w;
		});
		if (sai || /[^\d\s.+\-*\/()?:<>=!&|,]/.test(bt.replace(/\b[FV]\.\w+/g, ""))) return null;
		var F = {
			min: Math.min, max: Math.max, abs: Math.abs,
			round: function (x, d) { var m = Math.pow(10, Number(d) || 0); return Math.round(x * m) / m; },
			"if": function (c, a, b) { return c ? a : b; },
			and: function () { return [].every.call(arguments, Boolean); },
			or: function () { return [].some.call(arguments, Boolean); }
		}, v;
		try { v = Number(eval("(" + bt + ")")); } catch (e) { return null; }
		return isFinite(v) ? v : null;
	},

	tinhKPI: function (ct, V) {
		var me = HrmsBaoCaoPhieuLuongNV, kq = { gt: {}, loi: [] };
		String(ct || "").split(";").forEach(function (p, i) {
			var m = p.match(/^\s*kpi\s*([1-4])\s*=([\s\S]*)$/i), so = m ? Number(m[1]) : i + 1, bt = (m ? m[2] : p).trim();
			if (!bt || so > 4) return;
			if ((/\b(khoan|k3)\b/i.test(bt) && !V.khoan) || (/\b(khoantd|k5)\b/i.test(bt) && !V.khoantd)) { kq.gt["kpi" + so] = 0; return; }
			var v = me.tinhCT(bt, V);
			if (v === null) kq.loi.push("kpi" + so); else kq.gt["kpi" + so] = Math.max(0, Math.round(v));
		});
		return kq;
	},

	// TODO TF: trả về các NVTT do TF quản lý để cộng khoán/sản lượng khu vực; tạm thời chỉ chính nhân viên
	dsNhanVienSanLuong: function (ma, vitri) { return Promise.resolve([ma]); },

	pad: function (x) { return (x < 10 ? "0" : "") + x; },
	ngayISO: function (v) {
		if (!v) return "";
		var s = String(v), pad = HrmsBaoCaoPhieuLuongNV.pad;
		if (/T.*(Z|[+-]\d\d:?\d\d)$/i.test(s)) { var d = new Date(s); if (!isNaN(d)) return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
		return s.substring(0, 10);
	},
	oCo: function (v) { return v != null && String(v).trim() !== ""; },
	congThang: function (iso, soThang, soNgay) {
		var pad = HrmsBaoCaoPhieuLuongNV.pad, a = String(iso).split("-").map(Number), d = new Date(a[0], a[1] - 1 + soThang, a[2]);
		if (d.getDate() !== a[2]) d = new Date(a[0], a[1] + soThang, 0);
		d.setDate(d.getDate() + (soNgay || 0));
		return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
	},

	soNgayPhep: function (muc) {
		var s = String(muc && muc.hotroluong != null ? muc.hotroluong : "").trim().replace(/^=/, "").replace(/;\s*$/, "")
			.replace(/^(hotroluong|ngayphep)\s*=\s*/i, "").replace(/\s+/g, "").replace(/(\d),(\d)/g, "$1.$2");
		if (!s) return 0;
		var m = s.match(/^(?:\d+(?:\.\d+)?)$/) ? [0, s] : s.match(/^min\((?:ngayphep[,;](\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)[,;]ngayphep)\)$/i);
		return m ? Number(m[1] || m[2]) : null;
	},

	docNen: function (ma) {
		var sel = HrmsBaoCaoPhieuLuongNV.sel;
		return Promise.all([
			sel("ba_ungvien", { select: "mauv,manhanvien,status,vitrilv,makhuvuc", where: ["manhanvien", "=", ma] }),
			sel("bangluong", { select: "idbangluong,tenbangluong,tungay,denngay,madoitac,phisinhhoat,chot", limit: 1000 })
		]);
	},

	// Hợp đồng, bảng lương, mức lương của nhân viên trong tháng (dùng chung với màn xin nghỉ phép)
	// baoViTri: gọi ngay khi biết vị trí để nơi gọi đọc trước dữ liệu theo vị trí
	timMucLuong: async function (ma, nam, thang, nen, baoViTri) {
		var me = HrmsBaoCaoPhieuLuongNV, sel = me.sel, ngay = me.ngayISO;
		var pad = me.pad;
		nam = Number(nam); thang = Number(thang);
		var dau = nam + "-" + pad(thang) + "-01", cuoi = nam + "-" + pad(thang) + "-" + pad(new Date(nam, thang, 0).getDate());
		var r = await (nen || me.docNen(ma));
		if (r[0] === null || r[1] === null) throw new Error("Không đọc được dữ liệu tính lương (" + me.loiDoc + ").");
		// ba_hopdong.manhanvien lưu ID ứng viên (ba_ungvien.mauv), không phải mã nhân viên
		var dsMauv = r[0].map(function (x) { return x.mauv; }).filter(function (x) { return x != null && x !== ""; }).map(Number);
		var uv = r[0].filter(function (x) { return x.status === "OFFICIAL"; })[0] || r[0][0] || {}, khuvuc = uv.makhuvuc || "";
		var r2 = await Promise.all([
			// bhxh không còn ở ba_hopdong, đã tách sang bảng phuluchd
			dsMauv.length ? sel("ba_hopdong", { select: "idhopdong,ngaybatdau,ngayketthuc,vitrilv,loaihopdong,hesoluong", limit: 1000, where: ["manhanvien", "in", dsMauv] }) : [],
			khuvuc ? sel("khuvuc", { select: "makhuvuc,tenkhuvuc,phisinhhoat", where: ["makhuvuc", "=", khuvuc] }) : []
		]), dsHD = r2[0], kv = r2[1];
		if (dsHD === null) throw new Error("Không đọc được hợp đồng (" + me.loiDoc + ").");
		// Hợp đồng còn hiệu lực trong tháng, nhiều hợp đồng thì lấy bản mới nhất
		var hdAll = dsHD.filter(function (h) { var b = ngay(h.ngaybatdau); return b && b <= cuoi; });
		var hdThang = hdAll.filter(function (h) { var k = ngay(h.ngayketthuc); return !k || k >= dau; });
		var hd = hdThang.slice().sort(function (a, b) { return ngay(b.ngaybatdau) < ngay(a.ngaybatdau) ? -1 : 1; })[0] || {};
		var vitri = uv.vitrilv || hd.vitrilv;
		if (!vitri) {
			throw new Error("Chưa có vị trí làm việc cho mã " + ma +
				" trong kỳ " + thang + "/" + nam +
				"; không đọc được ba_hopdong.vitrilv hoặc ba_ungvien.vitrilv.");
		}
		if (baoViTri) baoViTri({ vitri: vitri, hdThang: hdThang });

		if (kv === null) throw new Error("Không đọc được khu vực (" + me.loiDoc + ").");
		var coPSH = function (x) { return x && x.phisinhhoat != null && x.phisinhhoat !== ""; };
		var psh = coPSH(kv[0]) ? Number(kv[0].phisinhhoat) : 0, tenPSH = "phí sinh hoạt " + (psh ? "cao" : "thấp");
		var tenKV = (kv[0] && kv[0].tenkhuvuc) || khuvuc || "chưa có khu vực";
		var bl = r[1].filter(function (b) {
			var chot = !Object.prototype.hasOwnProperty.call(b || {}, "chot") || me.daChot(b.chot);
			return chot &&
				(!ngay(b.tungay) || ngay(b.tungay) <= cuoi) &&
				(!ngay(b.denngay) || ngay(b.denngay) >= dau);
		}).filter(function (b) { return !coPSH(b) || Number(b.phisinhhoat) === psh; })
			.sort(function (a, b) { return (coPSH(b) - coPSH(a)) || (ngay(b.tungay) < ngay(a.tungay) ? -1 : 1); });
		if (!bl.length) throw new Error("Không có bảng lương " + tenPSH + " hiệu lực tháng " + thang + "/" + nam + " (khu vực " + tenKV + ").");
		var ml = await sel("mucluong", { where: [["mavitrilv", "=", vitri], ["idbangluong", "in", bl.map(function (b) { return b.idbangluong; })]] });
		if (ml === null) throw new Error("Không đọc được mức lương.");
		var khop = bl.filter(function (b) { return ml.some(function (m) { return String(m.idbangluong) === String(b.idbangluong); }); });
		if (!khop.length) throw new Error("Chưa khai mức lương cho vị trí " + vitri + " trong bảng lương " + tenPSH + " hiệu lực tháng " + thang + "/" + nam + " (khu vực " + tenKV + ").");
		// Nhiều bảng lương cùng hiệu lực có mức lương cho vị trí này: lấy bản ghi đầu bảng (ID nhỏ nhất) và cảnh báo
		var trung = khop.length > 1 ? khop.slice().sort(function (a, b) { return Number(a.idbangluong) - Number(b.idbangluong); }) : null;
		var bang = trung ? trung[0] : khop[0];
		var muc = ml.filter(function (m) { return String(m.idbangluong) === String(bang.idbangluong); })
			.sort(function (a, b) {
				return Number(a.idmucluong ?? a.id ?? 0) - Number(b.idmucluong ?? b.id ?? 0);
			})[0];
		var batDauSom = hdAll.map(function (h) { return ngay(h.ngaybatdau); }).sort()[0] || ngay(hd.ngaybatdau);
		var tenBang = function (b) { return String(b.tenbangluong || "").trim() || "ID " + b.idbangluong; };
		var canhTrung = trung ? "Trùng " + trung.length + " bảng lương: " + (trung.length <= 3
			? trung.map(tenBang).join(", ")
			: trung.slice(0, 2).map(tenBang).join(", ") + " và " + (trung.length - 2) + " bảng khác") + ", cần kiểm tra lại bảng lương." : "";
		return { uv: r[0], hd: hd, hdThang: hdThang, batDauSom: batDauSom, vitri: vitri, bang: bang, muc: muc, trung: trung ? trung.length : 0, canhTrung: canhTrung };
	},

	tinhLuong: async function (ma, rec, nen) {
		var me = HrmsBaoCaoPhieuLuongNV, sel = me.sel;
		var n = function (v) { return Number(v) || 0; };
		var bit = function (v) { return v === true || v === 1 || v === "1" || String(v).toLowerCase() === "true"; };
		var pad = me.pad;
		var ngay = me.ngayISO;
		var nam = Number(rec.nam), thang = Number(rec.thang), cuoiD = new Date(nam, thang, 0);
		var dau = nam + "-" + pad(thang) + "-01", cuoi = nam + "-" + pad(thang) + "-" + pad(cuoiD.getDate());
		var ngayCC = function (v) { var s = String(v == null ? "" : v).trim(); return /^\d{1,2}$/.test(s) ? nam + "-" + pad(thang) + "-" + pad(Number(s)) : ngay(s); };
		var canh = [];

		// Đọc song song; phần theo vị trí gọi ngay khi biết vị trí, không chờ mức lương
		var nenP = nen || me.docNen(ma), baoVT, vtP = new Promise(function (ok) { baoVT = ok; });
		var mlP = me.timMucLuong(ma, nam, thang, nenP, function (x) { baoVT(x); });
		mlP.catch(function () { baoVT(null); });
		var theoVT = function (fn) { return vtP.then(function (x) { return x ? fn(x) : null; }); };
		var loaiPCP = sel("loaiphucap", { limit: 1000 });
		var sanPhamP = sel("sanpham", { select: "masanpham,ket", limit: 5000 }).then(function (x) { return x || []; });
		var nptP = nenP.then(function (rr) {
			if (!rr || !rr[0]) return [];
			var ds = rr[0].map(function (x) { return x.mauv; }).filter(function (x) { return x != null && x !== ""; }).map(Number);
			return ds.length ? sel("nguoiphuthuoc", { select: "nptid,mauv,hoten,ngaysinh,cccd", limit: 1000, where: ["mauv", "in", ds] }) : [];
		});
		var phuCapP = theoVT(function (x) { return sel("phucap", { limit: 5000, where: ["mavitrilv", "=", x.vitri] }); });
		var viTriP = theoVT(function (x) { return sel("vitrilv", { select: "mavitrilv,tenvitrilv", where: ["mavitrilv", "=", x.vitri] }); });
		var phuLucP = theoVT(function (x) {
			var id = (x.hdThang || []).map(function (h) { return h.idhopdong; }).filter(function (v) { return v != null && v !== ""; }).map(Number);
			return id.length ? sel("phuluchd", { select: "phulucid,idhopdong,bhxh,congdoan,tencongty,tungay,denngay", limit: 1000, where: ["idhopdong", "in", id] }) : [];
		});
		var dsNVP = theoVT(function (x) { return me.dsNhanVienSanLuong(ma, x.vitri); });
		var chiTiet = function (bang, cotId, gioiHan, dk, bangCT, chonCT, gioiHanCT) {
			return dsNVP.then(function (dsNV) {
				if (!dsNV) return null;
				return sel(bang, { select: cotId, limit: gioiHan, where: [["manhanvien", "in", dsNV], ["nam", "=", nam], ["thang", "=", thang]].concat(dk) }).then(function (a) {
					if (a === null) return null;
					var id = a.map(function (x) { return x[cotId]; });
					return id.length ? sel(bangCT, { select: chonCT, limit: gioiHanCT, where: [cotId, "in", id] }) : [];
				});
			});
		};
		var chiTieuP = chiTiet("chitieu", "idchitieu", 1000, [], "chitieu_ct", "masanpham,soluong,trongdiem", 5000);
		var chamCongSLP = chiTiet("chamcong", "idchamcong", 5000, [["dulieu", "=", 0]], "chamcong_ct", "idchamcong,masanpham,daucuoi,soluong", 20000);

		var r = await Promise.all([
			mlP,
			sel("chamcong_v", { select: "idchamcong,ngay,chamcong,cong", limit: 20000, where: [["manhanvien", "=", ma], ["nam", "=", nam], ["thang", "=", thang], ["dulieu", "=", 0]] }),
			sel("ngayle", { select: "idngayle,tenngayle,loaingay,tungay,denngay,hesoluong", limit: 1000 }),
			sel("ba_ungvien", { select: "manhanvien,ngaysinh", where: ["manhanvien", "=", ma] })
		]);
		if (r[1] === null || r[2] === null) throw new Error("Không đọc được dữ liệu tính lương (" + me.loiDoc + ").");
		var ML = r[0], hd = ML.hd, vitri = ML.vitri, muc = ML.muc, bang = ML.bang;
		if (r[1].length >= 20000) throw new Error("Chấm công chạm giới hạn 20000 dòng. Dừng tính lương để tránh thiếu dữ liệu.");
		var seenAttendance = new Set();
		var cc = r[1].filter(function (c) {
			if (c.idchamcong == null || c.idchamcong === "") return true;
			var id = String(c.idchamcong);
			if (seenAttendance.has(id)) return false;
			seenAttendance.add(id);
			return true;
		});
		if (!hd.ngaybatdau) canh.push("Chưa có hợp đồng lao động hiệu lực tháng " + thang + "/" + nam + " nên không tính BHXH, Công đoàn, Sinh nhật và thâm niên = 0.");
		else if (!(Number(hd.loaihopdong) > 0)) canh.push("Hợp đồng chưa khai loại hợp đồng nên không tính BHXH, Công đoàn.");

		var theoNgay = {};
		cc.forEach(function (c) { var d = ngayCC(c.ngay); theoNgay[d] = (theoNgay[d] || 0) + Math.max(0, Number(c.cong) || 0); });
		var nc = Object.keys(theoNgay).reduce(function (s, d) { return s + Math.min(1, theoNgay[d]); }, 0);
		var ngayMa = function (ma2) { var d = {}; cc.forEach(function (c) { if (String(c.chamcong || "").trim().toUpperCase() === ma2) d[ngayCC(c.ngay)] = 1; }); return d; };
		var ngayPhep = Object.keys(ngayMa(me.MA_PHEP)).length;

		// Ngày lễ: chỉ tính khi đã làm đủ LE_THANG tháng; dsLe[ngày] = hệ số
		var hdTu = "", hdDen = ngay(hd.ngayketthuc), dsLe = {};
		if (ML.batDauSom) {
			var bs = ML.batDauSom.split("-").map(Number), du = new Date(bs[0], bs[1] - 1 + me.LE_THANG, bs[2]);
			if (du.getDate() !== bs[2]) du = new Date(bs[0], bs[1] + me.LE_THANG, 0);
			hdTu = du.getFullYear() + "-" + pad(du.getMonth() + 1) + "-" + pad(du.getDate());
		}
		r[2].forEach(function (x) {
			var tu = ngay(x.tungay), den = ngay(x.denngay) || tu;
			if (!tu) return;
			var heso = x.hesoluong == null || x.hesoluong === "" ? me.HE_SO_LE : Number(x.hesoluong) || 0;
			var a = tu.split("-").map(Number), d = new Date(a[0], a[1] - 1, a[2]);
			for (var i = 0; i < 400; i++, d.setDate(d.getDate() + 1)) {
				var k = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
				if (k > den || k > cuoi) break;
				if (k < dau || (hdTu && k < hdTu) || (hdDen && k > hdDen)) continue;
				dsLe[k] = Math.max(dsLe[k] || 0, heso);
			}
		});
		var maNL = ngayMa(me.MA_LE);
		Object.keys(maNL).forEach(function (k) { if (!(k in dsLe)) dsLe[k] = me.HE_SO_LE; });
		var ngayLe = 0, congLeLam = 0, heSoLeLam = 0, congLeHeSo = 0;
		Object.keys(dsLe).forEach(function (k) {
			var cong = Math.min(1, theoNgay[k] || 0);
			ngayLe += 1 - cong;
			congLeLam += cong;
			congLeHeSo += cong * dsLe[k];
			heSoLeLam += cong * Math.max(0, dsLe[k] - 1);
		});

		var batDau = ML.batDauSom || ngay(hd.ngaybatdau), thamNien = 0, ngayLam = 0, ngayBHXH = 0;
		if (batDau) {
			var b = batDau.split("-").map(Number), bd = new Date(b[0], b[1] - 1, b[2]), NGAY = 864e5;
			thamNien = Math.max(0, (nam - b[0]) * 12 + (thang - b[1]) - (cuoiD.getDate() < b[2] ? 1 : 0));
			var mot = new Date(b[0], b[1], b[2]); if (mot.getDate() !== b[2]) mot = new Date(b[0], b[1] + 1, 0);
			ngayLam = Math.round((cuoiD - bd) / NGAY) + 1;
			ngayBHXH = Math.round((cuoiD - mot) / NGAY) + 1;
		}
		var sn = r[3];
		var ngaySinh = ngay(((sn || []).filter(function (x) { return x.ngaysinh; })[0] || {}).ngaysinh), thangSinh = ngaySinh ? Number(ngaySinh.substring(5, 7)) : 0;

		var dsUV = ML.uv.map(function (x) { return x.mauv; }).filter(function (x) { return x != null && x !== ""; }), soNPT = 0;
		// r2: 0 phụ cấp, 1 loại phụ cấp, 2 vị trí, 3-4 (không dùng), 5 người phụ thuộc, 6 sản phẩm, 7 phụ lục HĐ
		var r2 = await Promise.all([
			phuCapP.then(function (a) { return a && a.filter(function (p) { return String(p.idbangluong) === String(bang.idbangluong); }); }),
			loaiPCP, viTriP, [], [], nptP, sanPhamP, phuLucP
		]);
		if (r2[5] === null) throw new Error("Không đọc được người phụ thuộc (" + me.loiDoc + ").");
		if (r2[7] === null) throw new Error("Không đọc được phụ lục hợp đồng (" + me.loiDoc + ").");
		if (r2.some(function (x) { return x === null; })) throw new Error("Không đọc được phụ cấp/sản lượng.");
		var daCo = {};
		r2[5].forEach(function (p) {
			var khoa = String(p.cccd || "").trim() || (String(p.hoten || "").trim().toLowerCase() + "|" + ngay(p.ngaysinh)) || p.nptid;
			if (!daCo[khoa]) { daCo[khoa] = 1; soNPT++; }
		});
		var r3 = await Promise.all([chiTieuP, chamCongSLP]);
		if (r3.some(function (x) { return x === null; })) throw new Error("Không đọc được chỉ tiêu/sản lượng.");

		var td = {}, khoan = 0, khoanTD = 0;
		r3[0].forEach(function (x) { khoan += n(x.soluong); if (bit(x.trongdiem)) { td[x.masanpham] = 1; khoanTD += n(x.soluong); } });
		var lan = {}, ban = {};
		r3[1].forEach(function (x) {
			var key = x.idchamcong + "\u0001" + x.masanpham, it = lan[key] || (lan[key] = { sp: x.masanpham }), f = ["a", "c", "n"][Number(x.daucuoi)];
			if (f === "n") it.n = (it.n || 0) + Math.max(0, n(x.soluong));
			else if (f && it[f] == null) it[f] = Math.max(0, n(x.soluong));
		});
		Object.keys(lan).forEach(function (key) {
			var it = lan[key];
			if (it.c != null) ban[it.sp] = (ban[it.sp] || 0) + Math.max(0, n(it.a) + n(it.n) - it.c);
		});
		var dsSP = Object.keys(ban), ket = {};
		r2[6].forEach(function (x) { ket[x.masanpham] = n(x.ket); });
		var dat = 0, datTD = 0, thieuKet = [];
		dsSP.forEach(function (m) {
			if (!(ket[m] > 0)) thieuKet.push(m);
			var v = ket[m] > 0 ? ban[m] / ket[m] : ban[m]; dat += v; if (td[m]) datTD += v;
		});
		var lam = function (v) { return Math.round(v * 100) / 100; };
		var k = { k1: me.CONG_CHUAN, k2: Math.min(me.CONG_CHUAN, Math.max(0, nc - congLeLam)), k3: lam(khoan), k4: lam(dat), k5: lam(khoanTD), k6: lam(datTD), k7: me.DIEM_TAC_PHONG };
		var pt = function (d, c) { return c > 0 ? Math.floor(d / c * 10000 + 1e-6) / 100 : 0; };
		k.k8 = pt(dat, khoan); k.k9 = pt(datTD, khoanTD);

		var vt = r2[2][0] || {}, partTime = me.PART_TIME.test(String(vitri) + " " + (vt.tenvitrilv || ""));
		var CC = me.CONG_CHUAN, ncTinh = Math.min(nc, CC), thu = [], gt = {}, chuaAD = {};
		var them = function (key, ten, v) { if (gt[key] == null) thu.push([key, ten]); gt[key] = (gt[key] || 0) + Math.round(v); };
		// Hệ số lương lấy từ hợp đồng hiệu lực trong tháng, trống thì tính 1
		var lcb = n(muc.luongcoban) * (hd.hesoluong == null || hd.hesoluong === "" ? 1 : n(hd.hesoluong));

		// Phụ lục hợp đồng: tích Không tham gia BHXH chỉ có hiệu lực khi tháng lương có ngày nằm trong Từ ngày – Đến ngày
		// (ô trống = không giới hạn phía đó). Hết thời gian thì dù có tích vẫn tính BHXH, Công đoàn, thuế như bình thường
		var vn = function (s) { return s ? s.replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3/$2/$1") : "…"; };
		// Đến ngày trước Từ ngày là nhập sai: báo trên phiếu và không áp dụng phụ lục đó
		var plSaiNgay = function (p) { var tu = ngay(p.tungay), den = ngay(p.denngay); return !!(tu && den && den < tu); };
		r2[7].filter(plSaiNgay).forEach(function (p) {
			canh.push("Phụ lục hợp đồng nhập sai ngày: Đến ngày (" + vn(ngay(p.denngay)) + ") trước Từ ngày (" + vn(ngay(p.tungay)) + ")" +
				(bit(p.bhxh) ? " nên chưa áp dụng Không tham gia BHXH" : "") + ". Vui lòng sửa lại phụ lục.");
		});
		var plKhongBH = r2[7].filter(function (p) {
			var tu = ngay(p.tungay), den = ngay(p.denngay);
			return bit(p.bhxh) && !plSaiNgay(p) && (!tu || tu <= cuoi) && (!den || den >= dau);
		});
		// Không tham gia BHXH nhưng tích "Đóng công đoàn" thì vẫn đóng công đoàn; không tích thì không đóng như logic cũ
		var plDongCD = plKhongBH.filter(function (p) { return bit(p.congdoan); });

		// Số tháng hợp đồng (mọi loại hợp đồng), dùng ở công thức thuế TNCN: hợp đồng ngắn hạn tính 10%
		// Ngày kết thúc để trống thì tính tới ngày hiện tại
		var homNay = new Date(), hdKTTrong = !ngay(hd.ngayketthuc);
		var hdBD = ngay(hd.ngaybatdau), soThangHD = 0;
		var hdKT = hdKTTrong ? homNay.getFullYear() + "-" + pad(homNay.getMonth() + 1) + "-" + pad(homNay.getDate()) : ngay(hd.ngayketthuc);
		if (hdBD && hdKT && hdKT >= hdBD) {
			var sauKT = me.congThang(hdKT, 0, 1), thg = 0;
			while (thg < 1200 && me.congThang(hdBD, thg + 1) <= sauKT) thg++;
			var moc = me.congThang(hdBD, thg), soNgay = function (a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); };
			soThangHD = thg + Math.floor(soNgay(moc, sauKT) / soNgay(moc, me.congThang(hdBD, thg + 1)) * 100) / 100;
		}

		var V = { luongcoban: lcb, ngayphep: ngayPhep, ngayle: ngayLe, thamnien: thamNien, ngaylam: ngayLam, ngaybhxh: ngayBHXH, thangsinh: thangSinh, thang: thang, nam: nam,
			loaihd: Number(hd.loaihopdong) || 0, songuoiphuthuoc: soNPT, giamtrubanthan: me.GIAM_TRU_BAN_THAN, giamtrunpt: me.GIAM_TRU_NPT,
			khongbhxh: plKhongBH.length ? 1 : 0, khongcongdoan: plKhongBH.length && !plDongCD.length ? 1 : 0,
			dongcongdoan: plDongCD.length ? 1 : 0, sothanghd: soThangHD, hdngan: 0 };
		Object.keys(me.BIEN_KPI).forEach(function (t) { V[t] = k[me.BIEN_KPI[t]]; });
		var ct = function (ma2) {
			var bt = me.ctNguon(ma2, muc), v = bt == null ? null : me.tinhCT(bt, V);
			if (v === null) { chuaAD[ma2] = 1; v = 0; }
			return v;
		};
		var ctHai = function (ma2) {
			var bt = me.ctNguon(ma2, muc), r = bt == null ? null : me.tinhKhoi(bt, V);
			if (!r) { chuaAD[ma2] = 1; return { nv: 0, cty: 0 }; }
			var coTen = r.gan.nv || r.gan.cty, tron = function (x) { return Math.max(0, Math.round(Number(x) || 0)); };
			return coTen ? { nv: tron(r.S.nv), cty: tron(r.S.cty) } : { nv: tron(r.cuoi), cty: 0 };
		};

		var coHT = me.oCo(muc.hotroluong), soPhep = me.soNgayPhep(muc);
		var ngayHT = !coHT ? 0 : Math.max(0, soPhep != null ? Math.min(ngayPhep, soPhep) : ct("hotroluong"));
		V.luongngay = partTime ? lcb : lcb / CC;
		V.parttime = partTime ? 1 : 0;
		V.ngaylelam = congLeLam; V.congleheso = congLeHeSo; V.songayle = Object.keys(dsLe).length;
		V.songaynghile = ngayLe; V.songaylamle = congLeLam;
		var heSoMax = Object.keys(dsLe).reduce(function (m, k) { return Math.max(m, dsLe[k]); }, 0) || me.HE_SO_LE;
		V.hesole = congLeLam > 0 ? congLeHeSo / congLeLam : heSoMax;
		V.tienlelam = Math.round(V.luongngay * heSoLeLam);
		// Lương cơ bản: ngày đi làm lễ đã trả ở mục Ngày lễ
		var ncThuong = Math.max(0, nc - congLeLam);
		them("luongcoban", "Lương cơ bản", partTime ? lcb * ncThuong : lcb / CC * Math.min(ncThuong, Math.max(0, CC - ngayHT - ngayLe - congLeLam)));

		var loai = {}, dienThoai = 0, anCa = 0, congTac = 0, tongPC = 0, pcKhongThue = 0, pcCoThue = 0, pcBHXH = 0;
		r2[1].forEach(function (l) { loai[l.maloaiphucap] = l; });
		var cot = Object.keys(r2[1][0] || {});
		var cotThue = cot.filter(function (c) { return /thue|tncn/i.test(c); })[0];
		var cotBH = cot.filter(function (c) { return /bhxh|baohiem|bh$|^bh/i.test(c) && !/maloai/i.test(c); })[0];
		r2[0].forEach(function (p) {
			var ma2 = String(p.maloaiphucap || ""), l = loai[ma2] || {}, tien = n(p.sotien), ten = l.tenphucap || ma2, v;
			if (me.oCo(p.congthuc)) {
				v = me.tinhCT(p.congthuc, Object.assign({}, V, { sotien: tien }));
				if (v === null) { chuaAD["pc_" + ma2] = 1; v = 0; }
			} else if (partTime) v = tien * nc;
			else if (bit(l.tinhtheongay)) v = tien / CC * ncTinh;
			else v = tien;
			v = Math.round(v);
			them("pc_" + ma2, ten, v);
			V["pc_" + ma2.toLowerCase().replace(/\W+/g, "_")] = gt["pc_" + ma2];
			tongPC += v;
			if (me.DIEN_THOAI.test(ma2 + " " + ten)) dienThoai += v;
			else if (me.AN_CA.test(ma2 + " " + ten)) anCa += v;
			else if (me.CONG_TAC.test(ma2 + " " + ten)) congTac += v;
			var coThue = cotThue ? bit(l[cotThue]) : !(me.DIEN_THOAI.test(ma2 + " " + ten) || me.AN_CA.test(ma2 + " " + ten) || me.CONG_TAC.test(ma2 + " " + ten));
			if (coThue) pcCoThue += v; else pcKhongThue += v;
			if (cotBH && bit(l[cotBH])) pcBHXH += Math.round(tien);
		});
		V.dienthoai = dienThoai; V.anca = anCa; V.congtacphi = congTac; V.phucap = tongPC;
		V.pckhongthue = pcKhongThue; V.pccothue = pcCoThue; V.pcbhxh = pcBHXH;

		var kpi = me.tinhKPI(muc.kpi, V);
		kpi.loi.forEach(function (x) { chuaAD[x] = 1; });
		var dsKPI = Object.keys(kpi.gt).concat(kpi.loi), soKPI = dsKPI.length ? Math.max.apply(null, dsKPI.map(function (x) { return Number(x.slice(3)); })) : 0;
		V.kpi = 0;
		for (var i = 1; i <= Math.max(soKPI, partTime ? 0 : 3); i++) { them("kpi" + i, "KPI " + i, kpi.gt["kpi" + i] || 0); V.kpi += kpi.gt["kpi" + i] || 0; }

		if (coHT) them("hotroluong", "Hỗ trợ lương" + (ngayHT ? " (" + ngayHT + " ngày phép)" : ""), V.luongngay * ngayHT);
		V.hotroluong = gt.hotroluong || 0;
		// Không tham gia BHXH: BHXH, công đoàn = 0, thuế theo cách không đóng BHXH. Không tham gia công đoàn: chỉ công đoàn = 0
		var tru = {}, cty = {}, h = V.khongbhxh ? { nv: 0, cty: 0 } : ctHai("bhxh");
		tru.bhxh = h.nv; cty.bhxh = h.cty; V.bhxh = h.nv; V.bhxhcty = h.cty;
		them("letet", "Ngày lễ" + (V.songayle ? " (" + V.songayle + " ngày)" : ""), Math.max(0, ct("letet"))); V.letet = gt.letet;
		them("sinhnhat", "Sinh nhật", Math.max(0, ct("sinhnhat"))); V.sinhnhat = gt.sinhnhat;
		V.tongthu = thu.reduce(function (s, x) { return s + gt[x[0]]; }, 0);
		if (V.khongcongdoan) h = { nv: 0, cty: 0 };
		else if (V.khongbhxh) {
			// Không tham gia BHXH nhưng có đóng công đoàn: ô congdoan thường xét bhxh>0, nên tính tạm BHXH lẽ ra phải đóng
			// (theo loại HĐ, ngày công…) để làm căn cứ, rồi trả lại BHXH = 0 trên phiếu
			var giuBH = V.bhxh, loiBH = chuaAD.bhxh, bh0 = ctHai("bhxh");
			if (loiBH) chuaAD.bhxh = loiBH; else delete chuaAD.bhxh;
			V.bhxh = bh0.nv;
			h = ctHai("congdoan");
			V.bhxh = giuBH;
			if (!h.nv && !h.cty && !chuaAD.congdoan) canh.push("Phụ lục tích Đóng công đoàn nhưng tháng này chưa đủ điều kiện đóng (loại hợp đồng / ngày công) nên công đoàn = 0.");
		}
		else h = ctHai("congdoan");
		tru.congdoan = h.nv; cty.congdoan = h.cty; V.congdoan = h.nv; V.congdoancty = h.cty;
		V.tntt = Math.round(ct("tntt"));
		// Ô thuế ở mucluong không có nhánh xét bhxh (bhxh>0, bhxh=0…) thì người không tham gia BHXH dùng công thức mẫu;
		// ô cũ chưa có điều kiện hợp đồng (sothanghd/hdngan) mà hợp đồng dưới THANG_HD_NGAN tháng cũng dùng công thức mẫu
		var ctThue = String(muc.thuetncn || "");
		var thueMau = (V.khongbhxh && !/\bbhxh\s*[<>=]/i.test(ctThue)) ||
			(me.oCo(ctThue) && !/\b(sothanghd|hdngan)\b/i.test(ctThue) && V.sothanghd > 0 && V.sothanghd < me.THANG_HD_NGAN);
		var btThue = thueMau ? me.CONG_THUC.thuetncn : me.ctNguon("thuetncn", muc), kqThue = btThue == null ? null : me.tinhKhoi(btThue, V);
		if (!kqThue) chuaAD.thuetncn = 1;
		tru.thuetncn = Math.max(0, Math.round(kqThue ? Number(kqThue.cuoi) || 0 : 0));
		// Thời hạn lấy theo số trong công thức (sothanghd>=3 / sothanghd<3), không có thì THANG_HD_NGAN
		var mThoiHan = String(btThue || "").match(/sothanghd\s*(?:>=|<)\s*(?:\w+\()?\s*(\d+(?:\.\d+)?)/i);
		var thoiHan = mThoiHan ? Number(mThoiHan[1]) : me.THANG_HD_NGAN;
		if (kqThue && hdBD && V.sothanghd < thoiHan) canh.push("Hợp đồng ngắn hạn (" + vn(hdBD) + " – " + (hdKTTrong ? "nay" : vn(hdKT)) + ") nên thuế TNCN tính 10%.");

		if (ML.canhTrung) canh.unshift(ML.canhTrung);
		return { thu: thu, gt: gt, tru: tru, cty: cty, k: k, congTong: nc, chuaAD: chuaAD, thieuKet: thieuKet, vitri: vt.tenvitrilv || vitri, canh: canh };
	},

	kyCua: function (r) { return Number(r.nam) * 12 + Number(r.thang); },
	dsKy: function (rows) {
		var ky = HrmsBaoCaoPhieuLuongNV.kyCua;
		return rows.map(ky).filter(function (k, i, a) { return k > 0 && a.indexOf(k) === i; }).sort(function (a, b) { return b - a; });
	},
	kyGanNhat: function (rows) {
		var now = new Date(), kyNay = now.getFullYear() * 12 + now.getMonth() + 1, ds = HrmsBaoCaoPhieuLuongNV.dsKy(rows);
		if (!ds.length) return null;
		return ds.filter(function (k) { return k <= kyNay; })[0] || ds[ds.length - 1];
	},
	gopKy: function (rows, kyChon) {
		var me = HrmsBaoCaoPhieuLuongNV;
		var cungKy = rows.filter(function (r) { return me.kyCua(r) === kyChon; });
		if (!cungKy.length) return null;
		cungKy.sort(function (a, b) { return (Number(a.lan) || 0) - (Number(b.lan) || 0); });
		var rec = Object.assign({}, cungKy[cungKy.length - 1]);
		[["sotien"]].concat(me.TRU, me.THU_DL).forEach(function (x) {
			rec[x[0]] = cungKy.reduce(function (s, r) { return s + (Number(r[x[0]]) || 0); }, 0);
		});
		["ghichu", "ghichutang", "ghichugiam"].forEach(function (c) {
			rec[c] = cungKy.map(function (r) { return String(r[c] == null ? "" : r[c]).trim(); })
				.filter(function (g, i, a) { return g && a.indexOf(g) === i; }).join("; ");
		});
		Object.defineProperty(rec, "_lan", { value: cungKy, enumerable: false });
		me.cacLan = cungKy;
		return rec;
	},

	layHoTen: function (ma, callback) {
		var me = HrmsBaoCaoPhieuLuongNV;
		NUT.ds.select({ url: me.url + "data/ba_ungvien", select: "manhanvien,hoten,status", where: ["manhanvien", "=", ma] }, function (uv) {
			var ds = uv.success ? uv.result : [];
			var nv = ds.filter(function (x) { return x.status === "OFFICIAL" && x.hoten; })[0] || ds.filter(function (x) { return x.hoten; })[0];
			if (nv) return callback(nv.hoten);
			NUT.ds.select({ url: me.url + "data/nhanvien_v", select: "hoten", where: ["manhanvien", "=", ma] }, function (r) {
				callback(r.success && r.result.length ? r.result[0].hoten : "");
			});
		});
	},

	show: function (rec, hoten, kq) {
		var me = HrmsBaoCaoPhieuLuongNV;
		var n = function (v) { return Number(v) || 0; };
		kq = kq || {};
		var THU = (kq.thu || []).concat(me.THU_DL), gt = kq.gt || {}, tru = kq.tru || {}, laTru = {}, tuDL = {};
		me.TRU.forEach(function (x) { laTru[x[0]] = 1; });
		me.THU_DL.forEach(function (x) { tuDL[x[0]] = 1; });
		var giaTri = function (key) { return laTru[key] ? n(tru[key] != null ? tru[key] : rec[key]) : tuDL[key] ? n(rec[key]) : n(gt[key]); };
		var cacLan = rec._lan || me.cacLan || [];
		var fmt = function (v) { return n(v).toLocaleString("vi-VN"); };
		var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
		var ngayVN = function (v) { return String(v || "").replace(/^(\d{4})-(\d{2})-(\d{2}).*/, "$3/$2/$1"); };
		var tong = function (ds) { return ds.reduce(function (s, x) { return s + giaTri(x[0]); }, 0); };
		var o = function (x) { return '<td>' + esc(x[1]) + '</td><td class="s' + (giaTri(x[0]) ? '' : ' z') + '">' + fmt(giaTri(x[0])) + '</td>'; };
		var chuaAD = kq.chuaAD || {}, mucLoi = THU.concat(me.TRU).filter(function (x) { return chuaAD[x[0]]; })
			.map(function (x) { return x[1].replace(/\s*\(.*\)$/, ""); });
		var soDong = Math.max(THU.length, me.TRU.length), dong = "";
		var cot = function (ds, i) { return i < ds.length ? o(ds[i]) : i === ds.length ? '<td class="trong" colspan="2" rowspan="' + (soDong - ds.length) + '"></td>' : ''; };
		for (var i = 0; i < soDong; i++) dong += '<tr>' + cot(THU, i) + cot(me.TRU, i) + '</tr>';
		// Ghi chú tăng / giảm: luôn hiện, tối đa 3 dòng
		var oGC = function (nhan, v, loai) {
			v = String(v == null ? "" : v).trim();
			return v ? '<td colspan="2"><div><i>' + nhan + '</i><em class="' + loai + '" title="' + esc(v) + '">' + esc(v) + '</em></div></td>'
				: '<td colspan="2" class="trongc"><div><i>' + nhan + '</i></div></td>';
		};
		dong += '<tr class="hpl-gc">' + oGC("Ghi chú tăng", rec.ghichutang, "thu") + oGC("Ghi chú giảm", rec.ghichugiam, "tru") + '</tr>';
		var tongThu = tong(THU), tongTru = tong(me.TRU), conLai = tongThu - tongTru, daChuyen = n(rec.sotien);
		var coChiTiet = !!(tongThu || tongTru);
		var thucNhan = coChiTiet ? conLai : daChuyen, chu = me.bangChu(thucNhan);
		var nhieuLan = cacLan.length > 1, ten = String(hoten || rec.hoten || n$.user.fullname || "").trim();

		var canh = "";
		if (!coChiTiet && daChuyen) canh = "Thực nhận tạm theo số tiền đã chuyển.";
		var canhThem = [];
		if (kq.loi) canhThem.push("Chưa tính được lương: " + esc(kq.loi));
		if (mucLoi.length) canhThem.push("Mục " + esc(mucLoi.join(", ")) + " lỗi, chưa áp dụng.");
		if (kq.thieuKet && kq.thieuKet.length) canhThem.push("Sản phẩm chưa khai quy đổi két (" + esc(kq.thieuKet.join(", ")) + ") đang tạm tính 1 đơn vị = 1 két.");
		if (kq.canh && kq.canh.length) canhThem.push(esc(kq.canh.join(" ")));
		if (canhThem.length) canh = canhThem.join(" ") + (canh ? " " + canh : "");
		var k = kq.k, so = function (v) { return Number(v).toLocaleString("vi-VN"); };
		var tron = function (v) { return so(Math.round(Number(v) || 0)); };
		var phanTram = function (p, ct) {
			if (!(ct > 0)) return "";
			return '<em class="' + (p >= 100 ? "dat" : p >= 90 ? "gan" : "chua") + '">' + Math.floor(p) + '%</em>';
		};
		var chiSo = k ? '<div class="hpl-chiso">' +
			'<div><span>Tổng ngày công</span><b>' + so(kq.congTong ?? 0) + '</b><small> / ' + so(k.k1) + '</small>' + phanTram(k.k1 > 0 ? (kq.congTong || 0) / k.k1 * 100 + 1e-9 : 0, k.k1) + '</div>' +
			'<div><span>Tổng sản lượng (két/thùng)</span><b>' + tron(k.k4) + '</b><small> / ' + tron(k.k3) + '</small>' + phanTram(k.k8, k.k3) + '</div>' +
			'<div><span>Trọng điểm (két/thùng)</span><b>' + tron(k.k6) + '</b><small> / ' + tron(k.k5) + '</small>' + phanTram(k.k9, k.k5) + '</div></div>' : '';
		var maNV = rec.manhanvien || me.EMP();
		var chuyen = nhieuLan
			? cacLan.map(function (r) { return '<div><span>Lần ' + esc(r.lan) + '</span><span><b>' + fmt(r.sotien) + ' đ</b> · ' + esc(ngayVN(r.ngaychuyen)) + '</span></div>'; }).join('')
			: daChuyen || rec.ngaychuyen ? '<div><span>Đã chuyển</span><span><b>' + fmt(daChuyen) + ' đ</b>' + (rec.ngaychuyen ? ' · ' + esc(ngayVN(rec.ngaychuyen)) : '') + (rec.lan != null ? ' · lần ' + esc(rec.lan) : '') + '</span></div>' : '';

		var kyXem = me.kyCua(rec), dsKy = me.dl && String(me.dl.ma).trim().toLowerCase() === String(maNV).trim().toLowerCase() && me.dl.rows.length ? me.dsKy(me.dl.rows) : [];
		if (dsKy.indexOf(kyXem) < 0) dsKy = dsKy.concat(kyXem).sort(function (a, b) { return b - a; });
		var tenKy = function (k) { var t = (k - 1) % 12 + 1; return 'Tháng ' + t + '/' + (k - t) / 12; };
		var oKy = me.dl && me.dl.rows.length && dsKy.length
			? '<span class="hpl-kyw"><button type="button" class="hpl-ky" aria-haspopup="true" aria-expanded="false" title="Chọn tháng để xem phiếu lương" data-ky="' + kyXem + '" onclick="HrmsBaoCaoPhieuLuongNV.moLich(this)">' + tenKy(kyXem) + '</button>' +
				'<div class="hpl-lich" role="dialog" aria-label="Chọn tháng" hidden></div></span>'
			: '<span>Tháng ' + esc(rec.thang) + '/' + esc(rec.nam) + '</span>';
		var ghiChu = function (nhan, v) {
			v = String(v == null ? "" : v).trim();
			return v ? '<div><span>' + nhan + '</span><span class="gc" title="' + esc(v) + '">' + esc(v) + '</span></div>' : '';
		};

		var html = me.css() + '<div class="hpl">' +
			'<div class="hpl-title"><div class="hpl-ten"><h2>PHIẾU LƯƠNG</h2>' + oKy + '</div>' +
			'<button type="button" class="hpl-dong" aria-label="Đóng" title="Đóng" onclick="NUT.w2popup.close()">&times;</button></div>' +
			'<div class="hpl-nv"><div class="hpl-nv-ten">' + esc(ten || maNV) + '</div>' +
			'<div class="hpl-nv-phu">Mã NV <b>' + esc(maNV) + '</b>' + (kq.vitri ? ' · ' + esc(kq.vitri) : '') + '</div></div>' +
			chiSo +
			'<div class="hpl-bang"><table class="hpl-tbl"><colgroup><col><col><col><col></colgroup>' +
			'<thead><tr><th colspan="2" class="thu"><span class="m">CÁC KHOẢN </span>THU NHẬP (VNĐ)</th><th colspan="2" class="tru"><span class="m">CÁC KHOẢN </span>KHẤU TRỪ (VNĐ)</th></tr></thead>' +
			'<tbody>' + dong + '</tbody><tfoot>' +
			'<tr><td>Tổng thu nhập</td><td class="s thu">' + fmt(tongThu) + '</td><td>Tổng khấu trừ</td><td class="s tru">' + fmt(tongTru) + '</td></tr>' +
			'<tr><td class="net" colspan="4"><div class="hpl-net"><span>TỔNG THỰC NHẬN</span>' +
			'<b>' + fmt(thucNhan) + ' đ</b></div></td></tr>' +
			'</tfoot></table></div>' +
			'<div class="hpl-ct">' +
			'<div><span>Bằng chữ</span><i>' + (thucNhan < 0 ? 'Âm ' + chu : chu.charAt(0).toUpperCase() + chu.slice(1)) + ' đồng chẵn</i></div>' +
			chuyen +
			ghiChu("Ghi chú", rec.ghichu) + '</div>' +
			'<div class="hpl-luuy"><b>Lưu ý</b>' + me.LUUY.map(function (t, i) { return '<div><span>(' + (i + 1) + ')</span> ' + esc(t) + '</div>'; }).join("") + '</div>' +
			(canh ? '<div class="hpl-canh" role="note">' + canh + '</div>' : '') +
			'</div>';

		var width = Math.min(me.RONG, window.innerWidth - 16), maxH = window.innerHeight - 16;
		var probe = document.createElement("div");
		probe.className = "w2ui-popup";
		probe.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden;height:auto;width:" + width + "px";
		probe.innerHTML = '<div class="w2ui-popup-body" style="position:static;height:auto"><div class="hpl-wrap">' + html + '</div></div>';
		document.body.appendChild(probe);
		var wrap = probe.firstChild.firstChild, tran = function () { return probe.offsetHeight + me.TIEU_DE_POPUP > maxH; };
		var gianHang = function () { for (var py = 5; py >= 2; py--) { wrap.style.setProperty("--py", py + "px"); if (!tran()) return true; } return false; };
		if (!gianHang()) { wrap.className += " hpl-gon"; gianHang(); }
		for (var z = 0.99; z >= 0.85 && tran(); z -= 0.01) wrap.style.zoom = z.toFixed(2);
		if (!tran()) wrap.style.overflow = "hidden";
		var height = Math.min(probe.offsetHeight + me.TIEU_DE_POPUP, maxH), body = probe.firstChild.innerHTML;
		document.body.removeChild(probe);

		me.khungPhieu().closest(".w2ui-popup-body").innerHTML = body;
		me.caoPhieu = height;
		Object.assign(NUT.w2popup.options, { width: width, height: height });
		NUT.w2popup.resize(width, height);
	}

	/* XUẤT EXCEL 
	 * Bật lại: thêm dấu phẩy sau hàm show, bỏ comment khối này, rồi trong show() thêm:
	 *   me.rec = rec; me.ten = ten;
	 *   và nút vào html: <button type="button" onclick="HrmsBaoCaoPhieuLuongNV.xuatExcel(this)">Tải Excel</button>

	EXCELJS: "https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js",
	GHICHU: ["Trường hợp không đóng bảo hiểm (giao khoán, dịch vụ, thử việc, không đủ ngày công…) trích 10% thuế TNCN khi tổng thu nhập từ 5.000.000đ",
		"Chi trả BHYT đối với người lao động chưa đủ công để đóng BHXH"],

	taiExcelJS: function (ok, loi) {
		if (window.ExcelJS && window.ExcelJS.Workbook) return ok();
		fetch(HrmsBaoCaoPhieuLuongNV.EXCELJS)
			.then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
			.then(function (code) {
				var module = { exports: {} };
				new Function("module", "exports", "define", code)(module, module.exports, undefined);
				if (!module.exports.Workbook) throw new Error("thư viện không hợp lệ");
				window.ExcelJS = module.exports;
			})
			.then(function () { ok(); }, function (e) { loi(new Error("Không tải được thư viện Excel (" + e.message + "), kiểm tra kết nối mạng")); });
	},

	xuatExcel: function (btn) {
		var me = HrmsBaoCaoPhieuLuongNV, rec = me.rec;
		if (!rec) return;
		var nhan = btn.lastChild, chu = nhan.textContent;
		var xong = function () { btn.disabled = false; nhan.textContent = chu; };
		var loi = function (e) { NUT.notify("⚠️ Xuất Excel lỗi: " + (e && e.message || e), "red"); xong(); };
		btn.disabled = true;
		nhan.textContent = "Đang tạo file…";
		me.taiExcelJS(function () {
			fetch("site/" + n$.user.siteid + "/" + n$.app.appid + "/LOGO.jpg")
				.then(function (r) { return r.ok ? r.arrayBuffer() : null; })
				.catch(function () { return null; })
				.then(function (logo) { return me.taoFile(rec, logo).xlsx.writeBuffer(); })
				.then(function (buf) {
					var a = document.createElement("a");
					a.href = URL.createObjectURL(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
					a.download = "PhieuLuong_" + String(rec.manhanvien || me.EMP()).replace(/[^\w-]+/g, "_") + "_" + rec.thang + "-" + rec.nam + ".xlsx";
					document.body.appendChild(a);
					a.click();
					a.remove();
					setTimeout(function () { URL.revokeObjectURL(a.href); }, 30000);
					NUT.notify("✔️ Đã lưu " + a.download, "green");
					xong();
				})
				.catch(loi);
		}, loi);
	},

	taoFile: function (rec, logo) {
		var me = HrmsBaoCaoPhieuLuongNV;
		var n = function (v) { return Number(v) || 0; };
		var FONT = "Times New Roman", SO = '#,##0;-#,##0;"-"', DO = "FF9B1C1C";
		var vien = { style: "thin", color: { argb: "FF9CA3AF" } };
		var khung = { top: vien, left: vien, bottom: vien, right: vien };
		var nen = function (argb) { return { type: "pattern", pattern: "solid", fgColor: { argb: argb } }; };

		var wb = new ExcelJS.Workbook();
		var ws = wb.addWorksheet("Phiếu lương", { views: [{ showGridLines: false }] });
		ws.columns = [{ width: 7 }, { width: 36 }, { width: 19 }, { width: 38 }];
		ws.pageSetup = {
			paperSize: 9, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true,
			margins: { left: 0.5, right: 0.5, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 }
		};
		var o = function (r, c, c2, v, font, can) {
			if (c2 > c) ws.mergeCells(r, c, r, c2);
			var cell = ws.getCell(r, c);
			cell.value = v;
			cell.font = Object.assign({ name: FONT, size: 12 }, font);
			cell.alignment = Object.assign({ vertical: "middle", wrapText: true }, can);
			return cell;
		};

		if (logo) ws.addImage(wb.addImage({ buffer: logo, extension: "jpeg" }), { tl: { col: 0.1, row: 0.1 }, ext: { width: 40, height: 40 } });
		o(1, 1, 4, "CÔNG TY CỔ PHẦN ĐẦU TƯ ORIT", { bold: true, size: 13 }, { indent: 6 });
		o(2, 1, 4, "Số 3/20, đường Ngụy Như Kon Tum, Thanh Xuân, Hà Nội", { size: 11 }, { indent: 6 });
		ws.getRow(1).height = 20;
		ws.getRow(2).height = 16;
		ws.getRow(4).height = 28;
		o(4, 1, 4, "PHIẾU LƯƠNG THÁNG " + rec.thang + "/" + rec.nam, { bold: true, size: 17, color: { argb: DO } }, { horizontal: "center" });
		o(6, 1, 2, { richText: [{ text: "Họ và tên: ", font: { name: FONT, size: 12 } }, { text: me.ten || "", font: { name: FONT, size: 12, bold: true } }] }, {}, {});
		o(6, 3, 4, { richText: [{ text: "Mã NV: ", font: { name: FONT, size: 12 } }, { text: String(rec.manhanvien || me.EMP()), font: { name: FONT, size: 12, bold: true } }] }, {}, { horizontal: "right" });
		o(7, 1, 2, "Ngày xuất phiếu: " + new Date().toLocaleDateString("vi-VN"), { size: 11, italic: true }, {});
		o(7, 3, 4, "Đơn vị tính: VNĐ", { size: 11, italic: true }, { horizontal: "right" });

		var r = 9;
		["STT", "Khoản mục", "Số tiền", "Ghi chú"].forEach(function (t, i) {
			var c = o(r, i + 1, i + 1, t, { bold: true, color: { argb: "FFFFFFFF" } }, { horizontal: "center" });
			c.fill = nen(DO);
			c.border = khung;
		});
		ws.getRow(r).height = 24;
		var dong = function (stt, ten, tien, ghichu, kieu) {
			r++;
			var dam = kieu != "muc", cells = [
				o(r, 1, 1, stt, { bold: dam, size: dam ? 12 : 11 }, { horizontal: "center" }),
				o(r, 2, 2, ten, { bold: dam, size: dam ? 12 : 11 }, {}),
				o(r, 3, 3, tien, { bold: dam, size: dam ? 12 : 11 }, { horizontal: "right" }),
				o(r, 4, 4, ghichu || "", { italic: true, size: 10, color: { argb: "FF4B5563" } }, {})
			];
			cells[2].numFmt = SO;
			cells.forEach(function (c) { c.border = khung; if (kieu == "nhom") c.fill = nen("FFFDF2E9"); if (kieu == "tong") c.fill = nen("FFFDE2C4"); });
			ws.getRow(r).height = Math.max(20, Math.ceil((ghichu || "").length / 40) * 13.5 + 6);
			return cells;
		};
		var nhom = function (stt, ten, ds) {
			var rNhom = r + 1, kq = ds.reduce(function (s, x) { return s + n(rec[x[0]]); }, 0);
			dong(stt, ten, { formula: "SUM(C" + (rNhom + 1) + ":C" + (rNhom + ds.length) + ")", result: kq }, "", "nhom");
			ds.forEach(function (x, i) {
				var ghi = { thuetncn: 1, phatsinhgiam: 2 }[x[0]];
				dong(i + 1, x[1] + (ghi ? " (" + ghi + ")" : ""), n(rec[x[0]]), ghi ? "(" + ghi + ") " + me.GHICHU[ghi - 1] : "", "muc");
			});
			return { dong: rNhom, tien: kq };
		};
		var thu = nhom("I", "THU NHẬP", me.THU), tru = nhom("II", "KHẤU TRỪ", me.TRU);
		var coCT = !!(thu.tien || tru.tien), thucnhan = coCT ? thu.tien - tru.tien : n(rec.sotien), khop = coCT;
		var cuoi = dong("III", "THỰC NHẬN (I − II)", khop ? { formula: "C" + thu.dong + "-C" + tru.dong, result: thucnhan } : thucnhan,
			khop ? "" : "Theo số liệu chi trả", "tong");
		cuoi.forEach(function (c) { c.font = Object.assign({}, c.font, { size: 13 }); });
		cuoi[2].font = Object.assign({}, cuoi[2].font, { color: { argb: "FFB91C1C" } });
		ws.getRow(r).height = 24;

		var chu = me.bangChu(thucnhan);
		r += 1;
		ws.getRow(r).height = 22;
		o(r, 1, 4, { richText: [{ text: "Bằng chữ: ", font: { name: FONT, size: 12 } }, { text: chu.charAt(0).toUpperCase() + chu.slice(1) + " đồng chẵn.", font: { name: FONT, size: 12, italic: true, bold: true } }] }, {}, {});
		return wb;
	}
	 HẾT KHỐI XUẤT EXCEL */
};