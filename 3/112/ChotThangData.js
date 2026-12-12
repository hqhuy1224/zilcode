/* Số liệu chốt tháng: đọc đợt DA_CHOT mới nhất theo vùng, không sửa chấm công gốc. */
var ChotThangData = {
    limit: 1000,
    key: function () { return JSON.stringify(Array.from(arguments, function (v) { return String(v == null ? '' : v).trim().toUpperCase(); })); },
    date: function (year, month, day) { return year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0'); },
    day: function (value) { return String(value || '').slice(0, 10); },
    number: function (value) {
        if (value == null || String(value).trim() === '') return null;
        if (typeof value !== 'number' && typeof value !== 'string') throw new Error('Ô số không hợp lệ.');
        if (typeof value === 'number') {
            if (!Number.isFinite(value) || value < 0 || value >= 1e15 || Number(value.toFixed(10)) !== value) throw new Error('Số không hợp lệ hoặc có quá 10 chữ số thập phân.');
            return value;
        }
        var text = String(value).trim();
        if (!/^\d+(?:[.,]\d{1,10})?$/.test(text)) throw new Error('Chỉ nhập số không âm, tối đa 10 chữ số thập phân; không dùng dấu phân cách hàng nghìn.');
        var n = Number(text.replace(',', '.'));
        if (!Number.isFinite(n) || n >= 1e15) throw new Error('Số vượt giới hạn xử lý chính xác.');
        return n;
    },
    round: function (value) { return Math.round(value * 1e10) / 1e10; },
    call: function (method, options) {
        return new Promise(function (resolve, reject) {
            var timer = setTimeout(function () { reject(new Error('Quá thời gian xử lý. Hãy kiểm tra lại trạng thái trước khi thử lại.')); }, 60000);
            try {
                NUT.ds[method](options, function (r) {
                    clearTimeout(timer);
                    if (!r || !r.success) return reject(new Error(r && typeof r.result === 'string' ? r.result : 'Không đọc/ghi được dữ liệu chốt tháng.'));
                    resolve(r.result);
                });
            } catch (e) { clearTimeout(timer); reject(e); }
        });
    },
    // SqlREST nối where thành SQL: escape literal trước khi chuyển cho adapter.
    safeWhere: function (where) {
        if (!Array.isArray(where)) return where;
        if (Array.isArray(where[0]) || where[0] === 'or' || where[0] === 'and') return where.map(this.safeWhere.bind(this));
        return where.map(function (v, i) { return i === 2 && typeof v === 'string' && where[1] !== 'in' ? v.replace(/'/g, "''") : v; });
    },
    select: async function (url, table, where, orderby) {
        var out = [], offset = 0;
        for (;;) {
            var rows = await this.call('select', {url: url + 'data/' + table, where: this.safeWhere(where),
                orderby: orderby, limit: this.limit, offset: offset});
            if (!Array.isArray(rows)) throw new Error('Dữ liệu ' + table + ' không hợp lệ.');
            out = out.concat(rows);
            if (rows.length < this.limit) return out;
            offset += rows.length;
            if (offset >= 200000) throw new Error('Dữ liệu quá lớn. Hãy thu hẹp kỳ hoặc khu vực.');
        }
    },
    selectIn: async function (url, table, field, values, where, orderby) {
        var ids = Array.from(new Set(values.map(String))), out = [];
        for (var i = 0; i < ids.length; i += 100) {
            var list = ids.slice(i, i + 100).map(function (v) { return v.replace(/'/g, "''"); }).join("','");
            out = out.concat(await this.select(url, table, (where || []).concat([[field, 'in', list]]), orderby));
        }
        return out;
    },
    latest: function (headers) {
        var map = new Map(), key = this.key;
        headers.filter(function (h) { return h.trangthai === 'DA_CHOT'; }).forEach(function (h) {
            var k = key(h.vung, h.nam, h.thang), previous = map.get(k);
            if (!previous || Number(h.phienban) > Number(previous.phienban)) map.set(k, h);
        });
        return Array.from(map.values());
    },
    load: async function (url, year, month, region) {
        var where = [['nam', '=', year], ['thang', '=', month], ['trangthai', '=', 'DA_CHOT']];
        if (region) where.push(['vung', '=', region]);
        var headers = this.latest(await this.select(url, 'chot_thang', where, 'idchotthang'));
        var ids = headers.map(function (h) { return h.idchotthang; });
        var parts = await Promise.all([
            this.selectIn(url, 'chot_cong_ct', 'idchotthang', ids, [], 'idchotcongct'),
            this.selectIn(url, 'chot_sanluong_ct', 'idchotthang', ids, [], 'idchotsanluongct')
        ]);
        this.validateClosed(headers, parts[0], parts[1]);
        return {headers: headers, cong: parts[0], sanluong: parts[1]};
    },
    validateClosed: function (headers, cong, sales) {
        var self = this, known = new Map(headers.map(function (h) { return [String(h.idchotthang), h]; }));
        [cong, sales].forEach(function (rows, type) {
            var seen = new Set();
            rows.forEach(function (r) {
                var h = known.get(String(r.idchotthang)), day = self.day(r.ngaylamviec);
                if (!h || !day.startsWith(h.nam + '-' + String(h.thang).padStart(2, '0') + '-')) throw new Error('Số chốt nằm ngoài kỳ hoặc đợt hợp lệ.');
                var key = self.key(r.manhanvien, r.madiemban, day, type === 0 ? '' : r.masanpham);
                if (seen.has(key)) throw new Error('Một dòng có số chốt ở nhiều khu vực. Cần đối soát: ' + r.manhanvien + ' / ' + day);
                seen.add(key);
            });
        });
    },
    loadUsing: async function (select, year, month) {
        async function read(table, where, orderby) {
            var result = [], offset = 0;
            for (;;) {
                var rows = await select(table, {where: where, orderby: orderby, offset: offset, limit: 1000});
                if (!Array.isArray(rows)) throw new Error('Không đọc được số chốt ' + table + '.');
                result = result.concat(rows);
                if (rows.length < 1000) return result;
                offset += rows.length;
                if (offset >= 200000) throw new Error('Số chốt vượt giới hạn đọc.');
            }
        }
        var headers = this.latest(await read('chot_thang', [['nam', '=', year], ['thang', '=', month], ['trangthai', '=', 'DA_CHOT']], 'idchotthang'));
        var ids = headers.map(function (h) { return h.idchotthang; }), result = {headers: headers, cong: [], sanluong: []};
        for (var i = 0; i < ids.length; i += 100) {
            var where = ['idchotthang', 'in', ids.slice(i, i + 100)];
            result.cong = result.cong.concat(await read('chot_cong_ct', where, 'idchotcongct'));
            result.sanluong = result.sanluong.concat(await read('chot_sanluong_ct', where, 'idchotsanluongct'));
        }
        this.validateClosed(headers, result.cong, result.sanluong);
        return result;
    },
    scoped: function (closed, employee, role, region) {
        var self = this, headers = closed.headers.filter(function (h) { return !region || self.key(h.vung) === self.key(region); });
        var ids = new Set(headers.map(function (h) { return String(h.idchotthang); }));
        var templates = new Map();
        headers.forEach(function (h) {
            var meta;
            try { meta = JSON.parse(h.ghichu || '{}'); } catch (_) { throw new Error('Thông tin đợt chốt không hợp lệ.'); }
            (meta.templates || []).forEach(function (r) { templates.set(self.key(r.manhanvien, r.madiemban), r); });
        });
        function matches(r) {
            if (!ids.has(String(r.idchotthang)) || (employee && self.key(r.manhanvien) !== self.key(employee))) return false;
            var template = templates.get(self.key(r.manhanvien, r.madiemban));
            return !role || (template && (role === 'BA' ? template.vitrilv === 'BA' : String(template.vitrilv || '').startsWith(role)));
        }
        return {headers: headers, templates: templates, cong: closed.cong.filter(matches), sanluong: closed.sanluong.filter(matches)};
    },
    report: async function (url, records, year, month, region, employee, role) {
        var closed = this.scoped(await this.load(url, year, month, region), employee, role, region);
        return {closed: closed, records: this.attendance(records, closed)};
    },
    applySales: function (records, closed, productKey, toCases) {
        var self = this, rows = records.map(function (r) {
            return Object.assign({}, r, {soldCases: Object.assign({}, r.soldCases), soldExact: Object.assign({}, r.soldExact)});
        }), groups = new Map();
        rows.forEach(function (r) {
            var k = self.key(r.manhanvien, r.madiemban, self.date(r.nam, r.thang, r.ngay));
            if (!groups.has(k)) groups.set(k, []);
            groups.get(k).push(r);
        });
        closed.sanluong.forEach(function (c) {
            var group = groups.get(self.key(c.manhanvien, c.madiemban, self.day(c.ngaylamviec)));
            if (!group) throw new Error('Thiếu dòng báo cáo cho số sản lượng đã chốt.');
            var code = String(c.masanpham).trim().toUpperCase(), key = productKey(code);
            if (!key) throw new Error('Sản phẩm đã chốt chưa có cột báo cáo: ' + code);
            var seen = new Set();
            group.forEach(function (r) {
                if (seen.has(String(r.idchamcong))) return;
                seen.add(String(r.idchamcong));
                var units = Number((r.soldExact || {})[code]) || 0;
                r[key] = self.round((Number(r[key]) || 0) - units);
                r.soldCases[key] = self.round((Number(r.soldCases[key]) || 0) - toCases(code, units));
                r.soldExact[code] = 0;
            });
            var cases = Number(c.sanluong_chot ?? c.sanluong_goc), factor = Number(c.hesoqd);
            if (c.donvi !== 'KET_THUNG' || !(factor > 0)) throw new Error('Đơn vị số chốt chưa được hỗ trợ: ' + c.donvi);
            var first = group[0];
            first[key] = self.round((Number(first[key]) || 0) + cases * factor);
            first.soldCases[key] = self.round((Number(first.soldCases[key]) || 0) + cases);
            first.soldExact[code] = self.round(cases * factor);
            // Các bản JOIN cùng ID phải mang cùng số; renderer sẽ loại trùng.
            group.forEach(function (r) {
                if (r !== first && String(r.idchamcong) === String(first.idchamcong)) {
                    r[key] = first[key]; r.soldCases[key] = first.soldCases[key]; r.soldExact[code] = first.soldExact[code];
                }
            });
        });
        return rows;
    },
    payrollDays: function (records, closed, employee, year, month) {
        var self = this;
        var applicable = this.scoped(closed, employee);
        var raw = records.map(function (r) { return Object.assign({}, r, {manhanvien: employee, nam: year, thang: month}); });
        return this.attendance(raw, applicable);
    },
    salesAdjustment: function (records, details, closed, employee, ket, focus) {
        var self = this, original = this.sales(records, details), total = 0, td = 0;
        this.scoped(closed, employee).sanluong.forEach(function (c) {
            var code = String(c.masanpham).trim().toUpperCase(), factor = Number(ket[code] ?? ket[c.masanpham]);
            if (!(factor > 0) || c.donvi !== 'KET_THUNG' || !(Number(c.hesoqd) > 0)) throw new Error('Không quy đổi được sản lượng đã chốt: ' + code);
            var old = original.get(self.key(c.manhanvien, c.madiemban, self.day(c.ngaylamviec), code)) || 0;
            var delta = Number(c.sanluong_chot ?? c.sanluong_goc) - old / factor;
            total += delta;
            if (focus[code] || focus[c.masanpham]) td += delta;
        });
        return {total: total, focus: td};
    },
    salesCases: function (records, details, closed, ket) {
        var self = this, source = this.sales(records, details), result = new Map();
        source.forEach(function (units, key) {
            var fields = JSON.parse(key), factor = Number(ket[fields[3]]);
            if (!(factor > 0)) throw new Error('Thiếu quy cách sản phẩm ' + fields[3] + '.');
            result.set(key, {manhanvien: fields[0], madiemban: fields[1], ngaylamviec: fields[2], masanpham: fields[3], cases: units / factor});
        });
        closed.sanluong.forEach(function (r) {
            if (r.donvi !== 'KET_THUNG' || !(Number(r.hesoqd) > 0)) throw new Error('Quy cách số chốt không hợp lệ.');
            result.set(self.key(r.manhanvien, r.madiemban, self.day(r.ngaylamviec), r.masanpham), {
                manhanvien: String(r.manhanvien).trim().toUpperCase(), madiemban: r.madiemban,
                ngaylamviec: self.day(r.ngaylamviec), masanpham: String(r.masanpham).trim().toUpperCase(), cases: Number(r.sanluong_chot ?? r.sanluong_goc)
            });
        });
        return Array.from(result.values());
    },
    monthly: async function (url, year, month, employee, region, role, sourceRecords) {
        var closed = this.scoped(await this.load(url, year, month, region), employee, role, region);
        if (!closed.cong.length && !closed.sanluong.length) return null;
        var where = [['nam', '=', year], ['thang', '=', month], ['dulieu', '=', 0]];
        if (employee) where.push(['manhanvien', '=', employee]);
        var raw = sourceRecords || await this.select(url, 'chamcong_v', where, 'idchamcong');
        var details = await this.selectIn(url, 'chamcong_ct', 'idchamcong', this.unique(raw).filter(function (r) { return !r._chotSynthetic; }).map(function (r) { return r.idchamcong; }), [], 'idchamcongct');
        var catalog = await this.select(url, 'sanpham', [], 'masanpham'), ket = {};
        catalog.forEach(function (p) { ket[String(p.masanpham).trim().toUpperCase()] = Number(p.ket); });
        var records = this.attendance(raw, closed), credits = this.allocate(records), cong = new Map();
        this.unique(records).forEach(function (r) {
            var code = String(r.manhanvien).trim().toUpperCase();
            cong.set(code, (cong.get(code) || 0) + credits.get(String(r.idchamcong)));
        });
        return {records: records, cong: cong, sales: this.salesCases(raw, details, closed, ket), ket: ket};
    },
    // Một ID view có thể lặp vì JOIN TL/TF. Không gộp các ID chấm công khác nhau.
    unique: function (records) {
        var seen = new Set();
        return records.filter(function (r) {
            var id = r.idchamcong;
            if (id == null || id === '') throw new Error('Chấm công thiếu ID, chưa thể xuất số liệu chốt.');
            if (seen.has(String(id))) return false;
            seen.add(String(id)); return true;
        });
    },
    allocate: function (records) {
        var self = this, groups = new Map(), values = new Map();
        this.unique(records).forEach(function (r) {
            var k = self.key(r.manhanvien, r.nam, r.thang, r.ngay);
            if (!groups.has(k)) groups.set(k, []);
            groups.get(k).push(r);
        });
        groups.forEach(function (rows) {
            var left = 1;
            rows.slice().sort(function (a, b) {
                return (new Date(a.thoigianden) - new Date(b.thoigianden)) || (Number(a.lan) - Number(b.lan)) || String(a.idchamcong).localeCompare(String(b.idchamcong));
            }).forEach(function (r) {
                var n = Number(r.cong);
                if (![0, 0.5, 1].includes(n)) throw new Error('Công không hợp lệ ở ID ' + r.idchamcong + '.');
                var take = Math.min(left, n); left -= take; values.set(String(r.idchamcong), take);
            });
        });
        return values;
    },
    sales: function (records, details) {
        var self = this, rounds = new Map(), stock = new Map(), result = new Map();
        this.unique(records).forEach(function (r) { rounds.set(String(r.idchamcong), r); });
        details.forEach(function (d) {
            var r = rounds.get(String(d.idchamcong));
            if (!r) return;
            var code = String(d.masanpham || '').trim(), kind = Number(d.daucuoi);
            if (!code || ![0, 1, 2].includes(kind)) return;
            var k = self.key(d.idchamcong, code), x = stock.get(k);
            if (!x) { x = {r: r, code: code}; stock.set(k, x); }
            if (x[kind] != null) return; // cùng quy tắc Daily: dòng đầu mỗi mã/loại.
            var n = Number(d.soluong);
            if (!Number.isFinite(n) || n < 0) throw new Error('Sản lượng nguồn không hợp lệ ở ID ' + d.idchamcong + '.');
            x[kind] = n;
        });
        stock.forEach(function (x) {
            if (x[1] == null) return;
            var r = x.r, k = self.key(r.manhanvien, r.madiemban, self.date(r.nam, r.thang, r.ngay), x.code);
            result.set(k, self.round((result.get(k) || 0) + Math.max(0, (x[0] || 0) + (x[2] || 0) - x[1])));
        });
        return result;
    },
    // Áp dụng công chốt vào dữ liệu báo cáo trong bộ nhớ; không tạo giờ/ảnh hoặc ghi bảng gốc.
    attendance: function (records, closed) {
        var self = this, rows = records.map(function (r) { return Object.assign({}, r); });
        if (closed.cong && closed.cong.length) {
            var allocated = this.allocate(records);
            rows.forEach(function (r) { r.cong = allocated.get(String(r.idchamcong)); });
        }
        var groups = new Map(), templates = new Map();
        rows.forEach(function (r) {
            var pair = self.key(r.manhanvien, r.madiemban);
            if (!templates.has(pair)) templates.set(pair, r);
            var k = self.key(r.manhanvien, r.madiemban, self.date(r.nam, r.thang, r.ngay));
            if (!groups.has(k)) groups.set(k, []);
            groups.get(k).push(r);
        });
        (closed.cong || []).forEach(function (c) {
            var k = self.key(c.manhanvien, c.madiemban, self.day(c.ngaylamviec)), group = groups.get(k);
            var value = Number(c.cong_chot ?? c.cong_goc);
            if (![0, 0.5, 1].includes(value)) throw new Error('Công đã chốt không hợp lệ.');
            if (group && group.length) {
                var anchor = String(group[0].idchamcong);
                group.forEach(function (r) { r.cong = String(r.idchamcong) === anchor ? value : 0; r._chot = true; });
            } else {
                var template = templates.get(self.key(c.manhanvien, c.madiemban)) ||
                    (closed.templates && closed.templates.get(self.key(c.manhanvien, c.madiemban)));
                if (!template) throw new Error('Số chốt có nhân viên/điểm bán ngoài dữ liệu đang xem: ' + c.manhanvien + ' / ' + c.madiemban);
                var parts = self.day(c.ngaylamviec).split('-').map(Number);
                rows.push(Object.assign({}, template, {idchamcong: 'CHOT:' + c.idchotcongct,
                    nam: parts[0], thang: parts[1], ngay: parts[2], cong: value, chamcong: '',
                    thoigianden: null, thoigianve: null, _chot: true, _chotSynthetic: true}));
            }
        });
        if (closed.cong && closed.cong.length) {
            var total = new Map();
            this.unique(rows).forEach(function (r) {
                var key = self.key(r.manhanvien, r.nam, r.thang, r.ngay);
                total.set(key, (total.get(key) || 0) + Number(r.cong));
                if (total.get(key) > 1 + 1e-8) throw new Error('Công đã chốt cộng với dữ liệu hiện có vượt 1/ngày: ' + r.manhanvien + ', ngày ' + r.ngay);
            });
        }
        return rows;
    }
};
if (typeof globalThis !== 'undefined') globalThis.ChotThangData = ChotThangData;
