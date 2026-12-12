/* Công cụ xuất/nhập số chốt. Mỗi lần xác nhận tạo một phiên bản mới, không sửa đợt DA_CHOT. */
var HrmsChotThang = {
    serviceIndex: 3,
    version: 'ZILCODE_CHOT_THANG_V1',
    productCodes: ['KEG','KEG1L','BOLD','BOLDL','LIGHT','LIGHTL','TRUCBACH','TRUCBACHL','HANOIPRE','HANOIPREL'],
    busy: false,
    state: null,
    ensureData: async function () {
        if (typeof ChotThangData === 'undefined') await import('./ChotThangData.js');
        return ChotThangData;
    },
    esc: function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); },
    el: function (id) { return document.getElementById('chot-' + id); },
    actor: function () {
        if (n$.user.tag) throw new Error('Tài khoản nhân viên không được tạo hoặc xác nhận đợt chốt.');
        var name = String(n$.user.username || n$.user.userid || '').trim();
        if (!name || name.length > 100) throw new Error('Không xác định được người thao tác.');
        return name;
    },
    run: async function () {
        if (n$.user.tag) { NUT.notify('Chức năng dành cho người phụ trách chốt tháng.', 'yellow'); return; }
        await this.ensureData();
        this.url = NUT.services[this.serviceIndex].url;
        this.state = null;
        var now = new Date(), self = this;
        NUT.openDialog({title: 'Chốt tháng · Công và sản lượng', width: Math.min(1200, window.innerWidth - 32),
            height: Math.min(800, window.innerHeight - 32),
            div: '<div style="height:100%;display:flex;flex-direction:column;padding:12px;box-sizing:border-box;gap:12px">' +
                '<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center"><label>Năm <input id="chot-year" type="number" min="1900" max="9999" style="width:80px" value="' + now.getFullYear() + '"></label>' +
                '<label>Tháng <input id="chot-month" type="number" min="1" max="12" style="width:60px" value="' + (now.getMonth() + 1) + '"></label>' +
                '<label>Khu vực ' + NUT.outerCboHTML(NUT.domains[1201].items, 'chot-region') + '</label>' +
                '<button class="w2ui-btn" id="chot-export">Tạo đợt và xuất 2 file Excel</button></div>' +
                '<div style="display:flex;gap:12px;flex-wrap:wrap"><label>File công <input id="chot-cong" type="file" accept=".xlsx"></label>' +
                '<label>File sản lượng <input id="chot-sales" type="file" accept=".xlsx"></label>' +
                '<button class="w2ui-btn" id="chot-preview">Đọc file và đối chiếu</button></div>' +
                '<div id="chot-status" role="status">Chọn tháng và khu vực để xuất. Khi nhận lại, chọn đủ hai file của cùng một đợt.</div>' +
                '<div id="chot-result" style="flex:1;overflow:auto;min-height:100px"></div>' +
                '<div><button class="w2ui-btn" id="chot-approve" disabled>Xác nhận chốt công và sản lượng</button>' +
                '<span> Số 0 thay thế số gốc; ô trống giữ số hiện có. Các tổng được tính lại.</span></div></div>',
            onOpen: function (event) { event.onComplete = function () {
                self.el('export').onclick = function () { self.action(function () { return self.exportFiles(); }); };
                self.el('preview').onclick = function () { self.action(function () { return self.preview(); }); };
                self.el('approve').onclick = function () { self.action(function () { return self.approve(); }); };
                ['cong', 'sales', 'year', 'month', 'region'].forEach(function (id) {
                    self.el(id).addEventListener('change', function () { self.state = null; self.el('approve').disabled = true; });
                });
            }; }
        });
    },
    action: async function (fn) {
        if (this.busy) return;
        this.busy = true;
        this.el('approve').disabled = true;
        var controls = ['export', 'preview', 'cong', 'sales', 'year', 'month', 'region'];
        controls.forEach(function (id) { HrmsChotThang.el(id).disabled = true; });
        try { await fn(); }
        catch (e) { this.state = null; this.status(e.message); NUT.notify(e.message, 'red'); }
        finally {
            this.busy = false;
            controls.forEach(function (id) { HrmsChotThang.el(id).disabled = false; });
            this.el('approve').disabled = !this.state;
        }
    },
    status: function (text) { this.el('status').textContent = text; },
    period: function () {
        var year = Number(this.el('year').value), month = Number(this.el('month').value), region = this.el('region').value;
        if (!Number.isInteger(year) || year < 1900 || year > 9999 || !Number.isInteger(month) || month < 1 || month > 12 || !String(region).trim()) {
            throw new Error('Chọn năm, tháng và một khu vực cụ thể.');
        }
        return {nam: year, thang: month, vung: region};
    },
    loadExcel: function () {
        if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
        if (this.excelPromise) return this.excelPromise;
        var self = this;
        this.excelPromise = new Promise(function (resolve, reject) {
            var saved = {define: window.define, module: window.module, exports: window.exports};
            var restore = function () { Object.keys(saved).forEach(function (k) { window[k] = saved[k]; }); };
            window.define = window.module = window.exports = undefined;
            var script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js';
            script.onload = function () { restore(); if (window.ExcelJS) resolve(window.ExcelJS); else reject(new Error('Không khởi tạo được thư viện Excel.')); };
            script.onerror = function () { restore(); script.remove(); reject(new Error('Không tải được thư viện Excel.')); };
            document.head.appendChild(script);
        }).catch(function (e) { self.excelPromise = null; throw e; });
        return this.excelPromise;
    },
    hash: async function (buffer) {
        var digest = await crypto.subtle.digest('SHA-256', buffer);
        return Array.from(new Uint8Array(digest), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    },
    headers: function (period) { return ChotThangData.select(this.url, 'chot_thang', [['nam', '=', period.nam], ['thang', '=', period.thang], ['vung', '=', period.vung]], 'idchotthang'); },
    details: async function (header) {
        var rows = await Promise.all([
            ChotThangData.select(this.url, 'chot_cong_ct', [['idchotthang', '=', String(header.idchotthang)]], 'idchotcongct'),
            ChotThangData.select(this.url, 'chot_sanluong_ct', [['idchotthang', '=', String(header.idchotthang)]], 'idchotsanluongct')
        ]);
        return {cong: rows[0], sanluong: rows[1]};
    },
    snapshot: async function (period) {
        var D = ChotThangData, url = this.url;
        var rows = await D.select(url, 'chamcong_v', [['nam', '=', period.nam], ['thang', '=', period.thang], ['dulieu', '=', 0]], 'sttkv,stt,manhanvien,madiemban,ngay,lan,idchamcong');
        var allocatedAll = D.allocate(rows);
        // View.vung được lọc trong bộ nhớ giống các báo cáo Daily hiện tại.
        rows = rows.filter(function (r) { return D.key(r.vung) === D.key(period.vung); });
        if (!rows.length) throw new Error('Không có dữ liệu chấm công trong khu vực/kỳ này.');
        rows.forEach(function (r) {
            if (Number(r.cong) > 0 && (!r.thoigianden || !r.thoigianve)) throw new Error('ID ' + r.idchamcong + ' có công nhưng thiếu giờ vào/ra. Cần đối soát nguồn trước khi xuất.');
        });
        var unique = D.unique(rows), catalog = await D.select(url, 'sanpham', [], 'masanpham');
        var detail = await D.selectIn(url, 'chamcong_ct', 'idchamcong', unique.map(function (r) { return r.idchamcong; }), [], 'idchamcongct');
        var closed = await D.load(url, period.nam, period.thang, period.vung);
        var allocated = allocatedAll, dailySales = D.sales(rows, detail), pairs = new Map(), cong = new Map();
        unique.forEach(function (r) {
            if (!r.manhanvien || !r.madiemban) throw new Error('Bản ghi chấm công thiếu mã nhân viên hoặc điểm bán: ' + r.idchamcong);
            var pair = D.key(r.manhanvien, r.madiemban);
            if (!pairs.has(pair)) pairs.set(pair, r);
            var k = D.key(r.manhanvien, r.madiemban, D.date(period.nam, period.thang, r.ngay));
            cong.set(k, (cong.get(k) || 0) + allocated.get(String(r.idchamcong)));
        });
        var closedCong = new Map(), closedSales = new Map();
        closed.cong.forEach(function (r) { closedCong.set(D.key(r.manhanvien, r.madiemban, D.day(r.ngaylamviec)), Number(r.cong_chot ?? r.cong_goc)); });
        closed.sanluong.forEach(function (r) { closedSales.set(D.key(r.manhanvien, r.madiemban, D.day(r.ngaylamviec), r.masanpham), r); });
        var supported = new Set(this.productCodes);
        detail.forEach(function (d) {
            if (!supported.has(String(d.masanpham || '').trim().toUpperCase())) throw new Error('Sản phẩm ' + d.masanpham + ' chưa được cấu hình trong báo cáo Daily. Cần bổ sung danh mục cột trước khi chốt.');
        });
        var products = catalog.filter(function (p) {
            if (!supported.has(String(p.masanpham || '').trim().toUpperCase())) return false;
            return !(p.hienthi === false || p.hienthi === 0 || p.hienthi === '0') || detail.some(function (d) { return D.key(d.masanpham) === D.key(p.masanpham); });
        });
        var result = {cong: [], sanluong: [], names: {}, templates: [], latest: closed.headers.map(function (h) { return String(h.idchotthang); }).join(',')};
        var count = new Date(period.nam, period.thang, 0).getDate();
        pairs.forEach(function (r) {
            var template = {};
            ['manhanvien','madiemban','makhuvuc','vung','phankhu','thitruong','tenthitruong','tenkhuvuc','hotenNVTT','vitrilv','stt','sttkv',
                'tendiemban','dms','sonha','duong','huyen','loaihinh','gioden','giove','gioden2','giove2','hotenquanly','machucvu','madoitac'].forEach(function (field) { template[field] = r[field]; });
            result.templates.push(template);
            result.names[D.key(r.manhanvien, r.madiemban)] = {hoten: r.hotenNVTT || r.manhanvien, tendiemban: r.tendiemban || r.madiemban};
            for (var day = 1; day <= count; day++) {
                var date = D.date(period.nam, period.thang, day), k = D.key(r.manhanvien, r.madiemban, date);
                result.cong.push({manhanvien: r.manhanvien, madiemban: r.madiemban, ngaylamviec: date,
                    cong_goc: closedCong.has(k) ? closedCong.get(k) : cong.get(k) || 0, cong_chot: null});
                products.forEach(function (p) {
                    var factor = Number(p.ket), sk = D.key(r.manhanvien, r.madiemban, date, p.masanpham);
                    if (!(factor > 0 && Number.isFinite(factor))) {
                        if (dailySales.get(sk) > 0) throw new Error('Sản phẩm ' + p.masanpham + ' thiếu quy cách két/thùng.');
                        return; // không xuất mã không có đơn vị quy đổi xác định.
                    }
                    var previous = closedSales.get(sk), value = previous ? Number(previous.sanluong_chot ?? previous.sanluong_goc) * Number(previous.hesoqd) / factor : (dailySales.get(sk) || 0) / factor;
                    result.sanluong.push({manhanvien: r.manhanvien, madiemban: r.madiemban, ngaylamviec: date,
                        masanpham: p.masanpham, donvi: 'KET_THUNG', hesoqd: factor, sanluong_goc: D.round(value), sanluong_chot: null});
                    result.names[D.key(p.masanpham)] = {tensanpham: p.tensanpham || p.masanpham};
                });
            }
        });
        if (!result.sanluong.length) throw new Error('Không có sản phẩm với quy cách két/thùng hợp lệ.');
        if (result.cong.length + result.sanluong.length > 200000) throw new Error('Đợt chốt quá lớn, cần thu hẹp phạm vi trước khi xuất.');
        return result;
    },
    insertHeader: async function (period, note) {
        var ready = await ChotThangData.select(this.url, 'chot_thang_cauhinh_v', [], 'phienban');
        if (ready.length !== 1 || Number(ready[0].san_sang) !== 1) throw new Error('Chưa cài đủ phần xác nhận chốt tháng trong DB. Chạy script ChotThangSetup.sql trước khi tạo đợt.');
        var headers = await this.headers(period), version = headers.reduce(function (max, h) { return Math.max(max, Number(h.phienban)); }, 0) + 1;
        var data = {nam: period.nam, thang: period.thang, vung: period.vung, phienban: version,
            trangthai: 'NHAP', nguoitao: this.actor(), ghichu: JSON.stringify(note)};
        var response = await ChotThangData.call('insert', {url: this.url + 'data/chot_thang', data: data, returnid: true});
        var id = Array.isArray(response) ? response[0] : response;
        if (id && typeof id === 'object') id = id.idchotthang ?? id.id;
        if (typeof id === 'number' && !Number.isSafeInteger(id)) throw new Error('API trả ID bigint dạng số vượt giới hạn chính xác. Cần trả ID dạng chuỗi.');
        if (!/^\d+$/.test(String(id))) throw new Error('API chưa trả ID đợt chốt. Kiểm tra đợt vừa tạo trước khi thử lại.');
        return Object.assign(data, {idchotthang: String(id)});
    },
    writeDetails: async function (header, data) {
        var D = ChotThangData, id = String(header.idchotthang);
        for (var spec of [['cong', 'chot_cong_ct'], ['sanluong', 'chot_sanluong_ct']]) {
            for (var i = 0; i < data[spec[0]].length; i += 100) {
                var batch = data[spec[0]].slice(i, i + 100).map(function (r) {
                    var item = Object.assign({}, r, {idchotthang: id});
                    delete item.idchotcongct; delete item.idchotsanluongct;
                    return item;
                });
                await D.call('insert', {url: this.url + 'data/' + spec[1], data: batch});
            }
        }
        var stored = await this.details(header);
        this.verifyStored(data, stored);
    },
    rowKey: function (row, type) {
        return ChotThangData.key(row.manhanvien, row.madiemban, ChotThangData.day(row.ngaylamviec), type === 'cong' ? '' : row.masanpham);
    },
    verifyStored: function (expected, actual) {
        var self = this;
        ['cong', 'sanluong'].forEach(function (type) {
            if (expected[type].length !== actual[type].length) throw new Error('Lưu chưa đủ chi tiết ' + type + '. Đợt vẫn ở trạng thái nháp.');
            var map = new Map(actual[type].map(function (r) { return [self.rowKey(r, type), r]; }));
            expected[type].forEach(function (r) {
                var a = map.get(self.rowKey(r, type)), fields = type === 'cong' ? ['cong_goc', 'cong_chot'] : ['sanluong_goc', 'sanluong_chot', 'hesoqd'];
                if (!a || fields.some(function (f) { return r[f] == null ? a[f] != null : a[f] == null || Math.abs(Number(r[f]) - Number(a[f])) > 1e-8; }) ||
                    (type === 'sanluong' && a.donvi !== r.donvi)) throw new Error('Chi tiết lưu không khớp. Đợt vẫn ở trạng thái nháp.');
            });
        });
    },
    publish: async function (header, state, fields) {
        await ChotThangData.call('update', {url: this.url + 'data/chot_thang', where: [['idchotthang', '=', String(header.idchotthang)], ['trangthai', '=', 'NHAP']],
            data: Object.assign({}, fields, {trangthai: state})});
        var rows = await ChotThangData.select(this.url, 'chot_thang', [['idchotthang', '=', String(header.idchotthang)]], 'idchotthang');
        if (rows.length !== 1 || rows[0].trangthai !== state) throw new Error('Chưa xác nhận được trạng thái đợt chốt. Kiểm tra lại trước khi thử.');
        return rows[0];
    },
    workbook: async function (ExcelJS, header, data, type) {
        var self = this, D = ChotThangData, wb = new ExcelJS.Workbook();
        wb.creator = 'Zilcode';
        wb.calcProperties = {fullCalcOnLoad: true};
        var meta = wb.addWorksheet('_ZILCODE'); meta.state = 'veryHidden';
        [[this.version], [String(header.idchotthang)], [type], [header.nam], [header.thang], [header.vung]].forEach(function (r) { meta.addRow(r); });
        var ws = wb.addWorksheet('Nhập số chốt'), days = new Date(header.nam, header.thang, 0).getDate();
        var fixed = ['Mã dòng', 'Mã nhân viên', 'Họ tên', 'Mã điểm bán', 'Tên điểm bán'];
        if (type === 'sanluong') fixed = fixed.concat(['Mã sản phẩm', 'Sản phẩm', 'Đơn vị', 'Quy cách']);
        var labels = fixed.concat(Array.from({length: days}, function (_, i) { return i + 1; }), ['Tổng']);
        ws.addRow(labels); ws.views = [{state: 'frozen', xSplit: fixed.length, ySplit: 1}];
        var groups = new Map();
        data[type].forEach(function (r) {
            var key = D.key(r.manhanvien, r.madiemban, type === 'cong' ? '' : r.masanpham);
            if (!groups.has(key)) groups.set(key, {r: r, values: {}});
            groups.get(key).values[Number(D.day(r.ngaylamviec).slice(-2))] = Number(r[type === 'cong' ? 'cong_goc' : 'sanluong_goc']);
        });
        groups.forEach(function (g, key) {
            var r = g.r, names = data.names && data.names[D.key(r.manhanvien, r.madiemban)] || {};
            var row = [key, r.manhanvien, names.hoten || r.manhanvien, r.madiemban, names.tendiemban || r.madiemban];
            if (type === 'sanluong') row = row.concat([r.masanpham, (data.names && data.names[D.key(r.masanpham)] || {}).tensanpham || r.masanpham, r.donvi, Number(r.hesoqd)]);
            var values = Array.from({length: days}, function (_, i) { return g.values[i + 1] || 0; });
            var excelRow = ws.addRow(row.concat(values, [values.reduce(function (a, b) { return D.round(a + b); }, 0)]));
            var letters = function (n) { var text = ''; while (n) { n--; text = String.fromCharCode(65 + n % 26) + text; n = Math.floor(n / 26); } return text; };
            excelRow.getCell(labels.length).value = {formula: 'SUM(' + letters(fixed.length + 1) + excelRow.number + ':' + letters(fixed.length + days) + excelRow.number + ')',
                result: values.reduce(function (a, b) { return D.round(a + b); }, 0)};
            for (var day = 1; day <= days; day++) {
                var cell = excelRow.getCell(fixed.length + day);
                cell.protection = {locked: false}; cell.numFmt = type === 'cong' ? '0.0' : '0.##########';
                cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FFFFF2CC'}};
                cell.dataValidation = type === 'cong' ? {type: 'list', allowBlank: true, formulae: ['"0,0.5,1"'], showErrorMessage: true} :
                    {type: 'decimal', operator: 'greaterThanOrEqual', allowBlank: true, formulae: [0], showErrorMessage: true};
            }
            excelRow.getCell(labels.length).note = 'Tổng tự tính theo các ngày. Phần mềm kiểm tra và tính lại khi nhập.';
        });
        ws.getColumn(1).hidden = true;
        labels.forEach(function (_, i) { ws.getColumn(i + 1).width = i < fixed.length ? (i === 2 || i === 4 || i === 6 ? 26 : 18) : 12; });
        ws.getRow(1).font = {bold: true}; ws.autoFilter = {from: {row: 1, column: 2}, to: {row: 1, column: labels.length}};
        // Chỉ ngăn sửa nhầm. Metadata/khóa vẫn được kiểm tra với bản lưu trên server khi nhập.
        await ws.protect('ZilcodeChotThang', {selectLockedCells: true, selectUnlockedCells: true, autoFilter: true});
        var help = wb.addWorksheet('Hướng dẫn');
        ['Chỉ sửa ô ngày màu vàng. Không thêm/xóa dòng hoặc đổi mã nhân viên, điểm bán, sản phẩm.',
            'Nhập 0 để chốt bằng 0. Để trống để giữ số đang có.',
            'Công chỉ nhận 0, 0.5 hoặc 1; tổng một người trong một ngày tối đa 1.',
            'Sản lượng theo két/thùng và đúng mã sản phẩm, quy cách ghi trên dòng.',
            'Tổng trong file tự tính; phần mềm kiểm tra và tính lại khi nhập.',
            'Gửi lại đủ cả hai file thuộc cùng đợt.'].forEach(function (text) { help.addRow([text]); });
        help.getColumn(1).width = 110;
        return wb;
    },
    download: function (buffer, name) {
        var link = document.createElement('a'), url = URL.createObjectURL(new Blob([buffer], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
        link.href = url; link.download = name; document.body.appendChild(link); link.click(); link.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    },
    exportFiles: async function () {
        this.state = null; this.status('Đang đọc số liệu và chuẩn bị hai file Excel…');
        var period = this.period(), ExcelJS = await this.loadExcel(), snapshot = await this.snapshot(period);
        var header = await this.insertHeader(period, {kind: 'EXPORT', latest: snapshot.latest,
            templates: snapshot.templates, names: snapshot.names, congCount: snapshot.cong.length, salesCount: snapshot.sanluong.length});
        await this.writeDetails(header, snapshot);
        var suffix = '_' + String(header.idchotthang) + '_' + period.nam + '-' + String(period.thang).padStart(2, '0') + '.xlsx';
        var output = [];
        for (var type of ['cong', 'sanluong']) {
            var wb = await this.workbook(ExcelJS, header, snapshot, type);
            output.push({buffer: await wb.xlsx.writeBuffer(), name: (type === 'cong' ? 'DailyChamCong_Chot' : 'DailySanLuong_Chot') + suffix});
        }
        // Chỉ đợt ghi đủ hai bảng chi tiết và tạo được hai file mới sẵn sàng nhập lại.
        await this.publish(header, 'CHO_XAC_NHAN', {tenfile_cong: output[0].name, tenfile_sanluong: output[1].name,
            checksumfile_cong: await this.hash(output[0].buffer), checksumfile_sanluong: await this.hash(output[1].buffer)});
        output.forEach(function (file) { HrmsChotThang.download(file.buffer, file.name); });
        this.status('Đã xuất đợt ' + header.idchotthang + ', phiên bản ' + header.phienban + '. Hai file có sheet Nhập số chốt để khách chỉnh từng ngày.');
    },
    parseWorkbook: function (wb, header, rows, type) {
        var D = ChotThangData, meta = wb.getWorksheet('_ZILCODE'), ws = wb.getWorksheet('Nhập số chốt');
        var names;
        try { names = JSON.parse(header.ghichu || '{}').names || {}; } catch (_) { throw new Error('Thông tin đợt xuất bị lỗi.'); }
        function scalar(cell) {
            if (cell.value && typeof cell.value === 'object') throw new Error('Không nhận công thức, liên kết hoặc ô dữ liệu đặc biệt trong vùng nhập.');
            return cell.value;
        }
        if (!meta || !ws || scalar(meta.getCell('A1')) !== this.version || String(scalar(meta.getCell('A2'))) !== String(header.idchotthang) ||
            scalar(meta.getCell('A3')) !== type || Number(scalar(meta.getCell('A4'))) !== Number(header.nam) ||
            Number(scalar(meta.getCell('A5'))) !== Number(header.thang) || scalar(meta.getCell('A6')) !== header.vung) {
            throw new Error('File không thuộc đúng đợt, tháng, khu vực hoặc loại dữ liệu.');
        }
        var map = new Map(), seen = new Set(), result = [], fixed = type === 'cong' ? 5 : 9;
        var days = new Date(header.nam, header.thang, 0).getDate();
        rows.forEach(function (r) {
            var key = D.key(r.manhanvien, r.madiemban, type === 'cong' ? '' : r.masanpham);
            if (!map.has(key)) map.set(key, new Map());
            map.get(key).set(Number(D.day(r.ngaylamviec).slice(-2)), r);
        });
        for (var day = 1; day <= days; day++) if (Number(scalar(ws.getCell(1, fixed + day))) !== day) throw new Error('Các cột ngày đã bị thay đổi.');
        ws.eachRow(function (row, rowNo) {
            if (rowNo === 1) return;
            var key = String(scalar(row.getCell(1)) || ''), source = map.get(key);
            if (!source || seen.has(key)) throw new Error('Dòng ' + rowNo + ': mã dòng lạ hoặc bị trùng.');
            seen.add(key);
            var sample = source.values().next().value;
            var identity = names[D.key(sample.manhanvien, sample.madiemban)] || {};
            if (String(scalar(row.getCell(3)) || '') !== String(identity.hoten || sample.manhanvien) ||
                String(scalar(row.getCell(5)) || '') !== String(identity.tendiemban || sample.madiemban)) throw new Error('Dòng ' + rowNo + ': tên nhân viên hoặc điểm bán đã bị sửa.');
            if (scalar(row.getCell(2)) !== sample.manhanvien || scalar(row.getCell(4)) !== sample.madiemban ||
                (type === 'sanluong' && (scalar(row.getCell(6)) !== sample.masanpham || scalar(row.getCell(8)) !== sample.donvi || Number(scalar(row.getCell(9))) !== Number(sample.hesoqd)))) {
                throw new Error('Dòng ' + rowNo + ': mã nhân viên, điểm bán, sản phẩm hoặc quy cách đã bị đổi.');
            }
            for (var day = 1; day <= days; day++) {
                var original = source.get(day);
                if (!original) throw new Error('Thiếu bản gốc ngày ' + day + ' của dòng ' + rowNo + '.');
                var value;
                try { value = D.number(scalar(row.getCell(fixed + day))); }
                catch (e) { throw new Error('Dòng ' + rowNo + ', ngày ' + day + ': ' + e.message); }
                if (type === 'cong' && value != null && ![0, 0.5, 1].includes(value)) throw new Error('Dòng ' + rowNo + ', ngày ' + day + ': công chỉ nhận 0, 0.5, 1.');
                var item = Object.assign({}, original); item[type === 'cong' ? 'cong_chot' : 'sanluong_chot'] = value; result.push(item);
            }
        });
        if (seen.size !== map.size || result.length !== rows.length) throw new Error('File thiếu dòng so với bản đã xuất.');
        return result;
    },
    validate: function (source, imported, current) {
        var D = ChotThangData, self = this, differences = [], totals = new Map();
        ['cong', 'sanluong'].forEach(function (type) {
            var currentMap = new Map(current[type].map(function (r) { return [self.rowKey(r, type), r]; }));
            if (current[type].length !== source[type].length) throw new Error('Danh sách nhân viên, điểm bán hoặc sản phẩm đã đổi từ lúc xuất. Hãy tạo đợt xuất mới.');
            imported[type].forEach(function (r) {
                var k = self.rowKey(r, type), now = currentMap.get(k), base = type === 'cong' ? 'cong_goc' : 'sanluong_goc', final = type === 'cong' ? 'cong_chot' : 'sanluong_chot';
                if (!now || Math.abs(Number(now[base]) - Number(r[base])) > 1e-8 ||
                    (type === 'sanluong' && (Number(now.hesoqd) !== Number(r.hesoqd) || now.donvi !== r.donvi))) {
                    throw new Error('Số liệu nguồn đã đổi: ' + r.manhanvien + ' / ' + r.madiemban + ' / ' + D.day(r.ngaylamviec) + '. Hãy xuất đợt mới.');
                }
                var value = r[final] == null ? Number(r[base]) : Number(r[final]);
                if (type === 'cong') {
                    var dayKey = D.key(r.manhanvien, D.day(r.ngaylamviec));
                    totals.set(dayKey, (totals.get(dayKey) || 0) + value);
                    if (totals.get(dayKey) > 1 + 1e-8) throw new Error('Tổng công vượt 1: ' + r.manhanvien + ', ngày ' + D.day(r.ngaylamviec) + '.');
                }
                if (r[final] != null && Math.abs(value - Number(r[base])) > 1e-8) differences.push({type: type, row: r, old: Number(r[base]), value: value});
            });
        });
        return differences;
    },
    preview: async function () {
        this.state = null; this.el('result').replaceChildren(); this.status('Đang đọc hai file và đối chiếu với bản xuất…');
        var files = [this.el('cong').files[0], this.el('sales').files[0]];
        if (files.some(function (f) { return !f || !/\.xlsx$/i.test(f.name) || f.name.length > 255 || f.size > 25 * 1024 * 1024; })) throw new Error('Chọn đủ hai file .xlsx, tên tối đa 255 ký tự, mỗi file không quá 25 MB.');
        var ExcelJS = await this.loadExcel(), buffers = await Promise.all(files.map(function (f) { return f.arrayBuffer(); }));
        var workbooks = await Promise.all(buffers.map(async function (buffer) { var wb = new ExcelJS.Workbook(); await wb.xlsx.load(buffer); return wb; }));
        var meta = workbooks[0].getWorksheet('_ZILCODE');
        var id = meta && meta.getCell('A2').value;
        if (!/^\d+$/.test(String(id))) throw new Error('File công không có mã đợt xuất hợp lệ.');
        var rows = await ChotThangData.select(this.url, 'chot_thang', [['idchotthang', '=', String(id)]], 'idchotthang');
        if (rows.length !== 1 || rows[0].trangthai !== 'CHO_XAC_NHAN') throw new Error('Đợt xuất không còn ở trạng thái chờ xác nhận.');
        var header = rows[0], period = this.period();
        if (ChotThangData.key(header.nam, header.thang, header.vung) !== ChotThangData.key(period.nam, period.thang, period.vung)) throw new Error('Tháng/khu vực đang chọn không khớp file.');
        var source = await this.details(header);
        var imported = {cong: this.parseWorkbook(workbooks[0], header, source.cong, 'cong'), sanluong: this.parseWorkbook(workbooks[1], header, source.sanluong, 'sanluong')};
        var hashes = await Promise.all(buffers.map(this.hash));
        var previous = (await this.headers(period)).find(function (h) { return h.trangthai === 'DA_CHOT' && h.checksumfile_cong === hashes[0] && h.checksumfile_sanluong === hashes[1]; });
        if (previous) { this.status('Hai file này đã được chốt ở đợt ' + previous.idchotthang + '. Không ghi trùng.'); return; }
        var current = await this.snapshot(period), changes = this.validate(source, imported, current);
        var table = document.createElement('table'); table.style.cssText = 'border-collapse:collapse;width:100%';
        var tr = table.insertRow();
        ['Loại', 'Nhân viên', 'Điểm bán', 'Ngày', 'Sản phẩm', 'Lúc xuất', 'Khách chốt', 'Chênh lệch'].forEach(function (label) { var th = document.createElement('th'); th.textContent = label; tr.appendChild(th); });
        changes.slice(0, 1000).forEach(function (change) {
            var tr = table.insertRow(), r = change.row;
            [change.type === 'cong' ? 'Công' : 'Sản lượng', r.manhanvien, r.madiemban, ChotThangData.day(r.ngaylamviec), r.masanpham || '', change.old, change.value, ChotThangData.round(change.value - change.old)].forEach(function (value) {
                var td = tr.insertCell(); td.textContent = String(value); td.style.cssText = 'border:1px solid #ddd;padding:5px';
            });
        });
        this.el('result').appendChild(table);
        this.state = {header: header, source: source, imported: imported, files: files.map(function (f) { return f.name; }), hashes: hashes, latest: current.latest};
        this.status('Đã kiểm tra đủ hai file. Có ' + changes.length + ' ô thay đổi' + (changes.length > 1000 ? ' (hiện 1.000 ô đầu)' : '') + '. Bấm Xác nhận chốt để áp dụng toàn bộ số trong file.');
    },
    approve: async function () {
        var state = this.state;
        if (!state) throw new Error('Đọc và đối chiếu hai file trước khi xác nhận.');
        this.state = null; this.status('Đang kiểm tra lại và lưu số chốt…');
        var period = {nam: Number(state.header.nam), thang: Number(state.header.thang), vung: state.header.vung};
        var headers = await this.headers(period);
        var duplicate = headers.find(function (h) { return h.trangthai === 'DA_CHOT' && h.checksumfile_cong === state.hashes[0] && h.checksumfile_sanluong === state.hashes[1]; });
        if (duplicate) { this.status('Hai file đã được chốt ở đợt ' + duplicate.idchotthang + '. Không ghi trùng.'); return; }
        var current = await this.snapshot(period);
        if (current.latest !== state.latest) throw new Error('Đã có phiên bản chốt mới. Hãy đối chiếu lại.');
        this.validate(state.source, state.imported, current);
        // Mỗi lần ghi dùng một header NHAP mới. Lỗi giữa chừng không công bố chi tiết dở dang.
        var sourceMeta = JSON.parse(state.header.ghichu || '{}');
        var header = await this.insertHeader(period, {kind: 'APPROVED', sourceExportId: String(state.header.idchotthang),
            previousApprovedId: state.latest, templates: sourceMeta.templates || [], names: sourceMeta.names || {},
            congCount: state.imported.cong.length, salesCount: state.imported.sanluong.length});
        await this.writeDetails(header, state.imported);
        var latest = ChotThangData.latest(await this.headers(period)).map(function (h) { return String(h.idchotthang); }).join(',');
        if (latest !== state.latest) throw new Error('Có đợt khác vừa chốt. Phiên bản vừa lưu giữ ở NHAP; hãy đọc lại hai file.');
        await this.publish(header, 'DA_CHOT', {nguoixacnhan: this.actor(), thoigian_xacnhan: new Date().toISOString(),
            tenfile_cong: state.files[0], tenfile_sanluong: state.files[1], checksumfile_cong: state.hashes[0], checksumfile_sanluong: state.hashes[1]});
        this.status('Đã chốt đợt ' + header.idchotthang + ', phiên bản ' + header.phienban + '. Dữ liệu chấm công và tồn kho gốc được giữ nguyên.');
    }
};
