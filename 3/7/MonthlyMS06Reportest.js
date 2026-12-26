var MonthlyMS06Report = {
  serviceIndex: 3,
  domainThiTruong: 1201,
  partner: "HABECO",
  template: "MonthlyMS06Report.html",
  chunkSize: 50,
  pageSize: 5000,
  limit: 20000,

  key: function (value) {
    return String(value == null ? "" : value)
      .trim()
      .toUpperCase();
  },

  isChot: function (row) {
    if (!Object.prototype.hasOwnProperty.call(row || {}, "chot")) return true;
    return /^(true|t|1)$/i.test(String(row.chot).trim());
  },

  run: function () {
    var now = new Date();
    var userTag = String(n$.user.tag || "").trim();
    var isAdmin = userTag.toLowerCase() === "admin";
    NUT.w2popup.open({
      title: "📜 <i>Monthly MS06 - Bảng tổng hợp lương</i>",
      width: 380,
      height: isAdmin ? 300 : 260,
      modal: true,
      body:
        '<table style="margin:auto">' +
        '<tr><td>Năm</td><td><input id="ms06Year" type="number" min="1900" max="9999" style="width:75px" value="' +
        now.getFullYear() +
        '"></td>' +
        '<td>Tháng</td><td><input id="ms06Month" type="number" min="1" max="12" style="width:55px" value="' +
        (now.getMonth() + 1) +
        '"></td></tr>' +
        '<tr><td>Đối tác</td><td colspan="3">HABECO</td></tr>' +
        '<tr><td>Khu vực</td><td colspan="3">' +
        NUT.outerCboHTML(NUT.domains[this.domainThiTruong].items, "ms06Area") +
        "</td></tr>" +
        '<tr><td>Vị trí</td><td colspan="3"><select id="ms06Role" style="width:100%">' +
        '<option value="" selected>---Tất cả---</option>' +
        '<option value="BA">BA</option>' +
        '<option value="BA_PT">BA_PartTime</option>' +
        '<option value="TL">TL</option>' +
        '<option value="TF">TF</option>' +
        '<option value="PG_Moving">PG Moving</option>' +
        '<option value="NVTT">NVTT</option>' +
        "</select></td></tr>" +
        (isAdmin
          ? '<tr><td colspan="4"><label><input id="ms06IncludeNoAttendance" type="checkbox"> Hiển thị cả NV chưa có chấm công (đối soát nội bộ)</label></td></tr>'
          : "") +
        "</table>",
      buttons:
        '<button class="w2ui-btn" onclick="NUT.w2popup.close()">⛌ Close</button>' +
        '<button class="w2ui-btn" onclick="MonthlyMS06Report.runReport()">✔️ Xuất báo cáo</button>',
    });
  },

  select: function (table, where, orderby, fields, limit, offset, strictLimit) {
    var service = NUT.services[this.serviceIndex],
      requestLimit = limit || this.limit;
    if (strictLimit === undefined) strictLimit = true;
    return new Promise(function (resolve, reject) {
      if (!service || !service.url)
        return reject(new Error("Thiếu cấu hình dịch vụ dữ liệu số 3."));
      var timer = setTimeout(function () {
        reject(new Error("Quá thời gian đọc " + table + "."));
      }, 60000);
      try {
        var quoteIn = function (value) {
          if (!Array.isArray(value)) return value;
          return value.map(function (item) {
            return typeof item === "number"
              ? item
              : "'" + String(item).replace(/'/g, "''") + "'";
          });
        };
        var normalizeWhere = function (value) {
          if (!Array.isArray(value)) return value;
          if (Array.isArray(value[0])) return value.map(normalizeWhere);
          if (String(value[1]).toLowerCase() === "in") {
            return [value[0], value[1], quoteIn(value[2])];
          }
          return value;
        };
        var query = {
          url: service.url + "data/" + table,
          where: normalizeWhere(where),
          orderby: orderby,
          limit: requestLimit,
          offset: offset || 0,
        };
        if (fields) query.select = fields;
        NUT.ds.select(query, function (response) {
          clearTimeout(timer);
          if (
            !response ||
            !response.success ||
            !Array.isArray(response.result)
          ) {
            return reject(new Error("Không đọc được " + table + "."));
          }
          if (strictLimit && response.result.length >= requestLimit) {
            return reject(
              new Error(
                table +
                  " chạm giới hạn " +
                  requestLimit +
                  " dòng. Báo cáo dừng để tránh thiếu số liệu.",
              ),
            );
          }
          resolve(response.result);
        });
      } catch (error) {
        clearTimeout(timer);
        reject(error);
      }
    });
  },

  selectPaged: async function (table, where, orderby, fields) {
    var result = [],
      offset = 0,
      pageSize = this.pageSize,
      page;
    do {
      page = await this.select(
        table,
        where,
        orderby,
        fields,
        pageSize,
        offset,
        false,
      );
      result = result.concat(page);
      offset += page.length;
    } while (page.length === pageSize);
    return result;
  },

  selectIn: async function (table, field, values, where, orderby, fields) {
    var ids = Array.from(
      new Set(
        values
          .filter(function (v) {
            return v != null && String(v).trim() !== "";
          })
          .map(String),
      ),
    );
    var result = [];
    for (var offset = 0; offset < ids.length; offset += this.chunkSize) {
      var list = ids.slice(offset, offset + this.chunkSize);
      var rows = await this.selectPaged(
        table,
        (where || []).concat([[field, "in", list]]),
        orderby,
        fields,
      );
      result = result.concat(rows);
    }
    return result;
  },

  loadData: async function (year, month) {
    var period = [
      ["nam", "=", year],
      ["thang", "=", month],
    ];
    var partner = [["madoitac", "=", this.partner]];
    var first = year + "-" + String(month).padStart(2, "0") + "-01";
    var last = first.slice(0, -2) + new Date(year, month, 0).getDate();
    var initial = await Promise.all([
      this.selectPaged(
        "chamcong",
        period.concat(partner),
        "idchamcong",
        "idchamcong,manhanvien,madiemban,makhuvuc,nam,thang,ngay,chamcong,thoigianden,thoigianve",
      ),
      this.select("ba_hopdong", [
        ["ngaybatdau", "<=", last],
        ["or", ["ngayketthuc", "is", null], ["ngayketthuc", ">=", first]],
      ]),
      this.selectPaged(
        "chitieu",
        period.concat(partner),
        null,
        "idchitieu,manhanvien,nam,thang,madoitac",
      ),
      this.select("bangluong"),
      this.select(
        "ngayle",
        null,
        null,
        "idngayle,tenngayle,loaingay,tungay,denngay,hesoluong",
      ),
      this.select("khuvuc"),
      this.select("vitrilv"),
      this.select("loaiphucap"),
      this.select("diemban"),
      this.select("chucvuhabeco", [["machucvu", "in", "TF','TL"]]),
      this.selectPaged("diluong", null, "manhanvien,nam,thang,lan"),
    ]);
    var active = await this.selectIn(
      "ba_ungvien",
      "mauv",
      initial[1].map(function (h) {
        return h.manhanvien;
      }),
    );
    // Use one canonical code for the cohort and every batched lookup.
    // Otherwise a diluong row such as " nv2 " can seed a separate cohort
    // from the NV2 employee master row and leave salary inputs unmatched.
    var employees = Array.from(
      new Set(
        initial[0]
          .concat(initial[2], active, initial[10])
          .map(function (r) {
            return this.key(r.manhanvien);
          }, this)
          .filter(Boolean),
      ),
    );
    // HABECO determines the cohort. For each employee, read the same monthly
    // attendance and targets as the payslip, whose queries have no partner filter.
    var headers = await Promise.all([
      this.selectIn(
        "chamcong",
        "manhanvien",
        employees,
        period,
        "idchamcong",
        "idchamcong,manhanvien,madiemban,makhuvuc,nam,thang,ngay,chamcong,thoigianden,thoigianve",
      ),
      this.selectIn(
        "chitieu",
        "manhanvien",
        employees,
        period,
        null,
        "idchitieu,manhanvien,nam,thang,madoitac",
      ),
      this.selectIn(
        "chamcong_v",
        "manhanvien",
        employees,
        period,
        "idchamcong",
        "idchamcong,manhanvien,nam,thang,ngay,chamcong,cong,madiemban,tenthitruong,vung",
      ),
    ]);
    // Read SQL-computed work credit for the same employee-month as the payslip.
    // Keep raw attendance for sales detail IDs; the view also supplies market labels.
    // chamcong_v can duplicate one attendance row when it joins TL/TF data.
    // Match DailyChamCongReport: keep one row per idchamcong before any
    // employee-day aggregation or payroll calculation.
    headers[2] = this.dedupeAttendance(headers[2]);
    var byId = new Map();
    headers[2].forEach(function (row) {
      if (row.idchamcong != null && !byId.has(String(row.idchamcong)))
        byId.set(String(row.idchamcong), row);
    });
    initial[0] = headers[0].map(function (row) {
      var credit = byId.get(String(row.idchamcong));
      return Object.assign({}, row, {
        tenthitruong: credit ? credit.tenthitruong : null,
        vung: credit ? credit.vung : null,
      });
    });
    initial[2] = headers[1];
    var sourced = await Promise.all([
      this.selectIn("ba_ungvien", "manhanvien", employees),
      // Phiếu lương cá nhân chọn kỳ đi lương gần nhất, không chỉ đúng
      // tháng đang xem. Nạp toàn bộ các kỳ để MS06 áp dụng cùng quy tắc.
      Promise.resolve(initial[10]),
      this.selectIn(
        "chitieu_ct",
        "idchitieu",
        initial[2].map(function (r) {
          return r.idchitieu;
        }),
        [],
        null,
        "idchitieu,masanpham,soluong,trongdiem",
      ),
      this.selectIn(
        "chamcong_ct",
        "idchamcong",
        initial[0].map(function (r) {
          return r.idchamcong;
        }),
        [],
        "idchamcongct",
        "idchamcong,masanpham,daucuoi,soluong",
      ),
      this.selectIn(
        "mucluong",
        "idbangluong",
        initial[3].map(function (r) {
          return r.idbangluong;
        }),
      ),
      this.selectIn(
        "phucap",
        "idbangluong",
        initial[3].map(function (r) {
          return r.idbangluong;
        }),
      ),
    ]);
    var ids = sourced[0].map(function (r) {
      return r.mauv;
    });
    var contractIds = initial[1]
      .map(function (h) {
        return h.idhopdong;
      })
      .filter(function (id) {
        return id != null && id !== "";
      });
    var optionalWarnings = [];
    var phuLuc = contractIds.length
      ? await this.selectIn(
          "phuluchd",
          "idhopdong",
          contractIds,
          [],
          null,
          "phulucid,idhopdong,bhxh,congdoan,tencongty,tungay,denngay",
        ).catch(function () {
          // Payslips use this table when contracts exist, but older
          // installations may not have deployed it yet. Keep the
          // employee rows and let the report flag the missing input.
          optionalWarnings.push(
            "Chưa đọc được bảng phuluchd; tạm tính như không có phụ lục hợp đồng.",
          );
          return [];
        })
      : [];
    var extras = await Promise.all([
      this.selectIn("ba_hopdong", "manhanvien", ids),
      this.selectIn("nguoiphuthuoc", "mauv", ids),
      this.selectIn(
        "sanpham",
        "masanpham",
        sourced[3].map(function (r) {
          return r.masanpham;
        }),
      ),
    ]);
    return {
      reportChamcong: headers[2],
      employees: employees,
      chamcong: initial[0],
      chamcong_v: headers[2],
      chitieu: initial[2],
      bangluong: initial[3],
      ngayle: initial[4],
      khuvuc: initial[5],
      vitrilv: initial[6],
      loaiphucap: initial[7],
      diemban: initial[8],
      chucvuhabeco: initial[9],
      ba_ungvien: sourced[0],
      diluong: sourced[1],
      chitieu_ct: sourced[2],
      chamcong_ct: sourced[3],
      mucluong: sourced[4],
      phucap: sourced[5],
      ba_hopdong: extras[0],
      nguoiphuthuoc: extras[1],
      sanpham: extras[2],
      phuluchd: phuLuc,
      warnings: optionalWarnings,
    };
  },

  index: function (rows, field) {
    var map = new Map(),
      key = this.key;
    rows.forEach(function (row) {
      var id = key(row[field]);
      if (!map.has(id)) map.set(id, []);
      map.get(id).push(row);
    });
    return map;
  },

  dedupeAttendance: function (rows) {
    var seenId = Object.create(null);
    return (rows || []).filter(function (row) {
      if (row.idchamcong == null || String(row.idchamcong).trim() === "")
        return true;
      var id = String(row.idchamcong);
      if (seenId[id]) return false;
      seenId[id] = true;
      return true;
    });
  },

  attendanceSummary: function (rows) {
    var byDay = {};
    (rows || []).forEach(function (row) {
      var day = String(row.ngay == null ? "" : row.ngay).trim();
      var cong = Number(row.cong);
      if (!day || ![0, 0.5, 1].includes(cong)) return;
      byDay[day] = (byDay[day] || 0) + cong;
    });
    return Object.keys(byDay).reduce(function (total, day) {
      return total + Math.min(1, byDay[day]);
    }, 0);
  },

  transferPosition: function (row) {
    return (
      row &&
      (row.mavitrilv != null && String(row.mavitrilv).trim() !== ""
        ? row.mavitrilv
        : row.vitrilv)
    );
  },

  latestTransfer: function (rows, year, month, role) {
    var report = this;
    var period = Number(year) * 12 + Number(month);
    var key = function (row) {
      return Number(row.nam) * 12 + Number(row.thang);
    };
    var eligible = rows.filter(function (row) {
      var value = key(row);
      return Number.isFinite(value) && value <= period;
    });
    if (role) {
      var wanted = this.key(role);
      var positioned = eligible.filter(function (row) {
        var position = report.transferPosition(row);
        return position != null && String(position).trim() !== "";
      });
      var matching = positioned.filter(function (row) {
        return report.key(report.transferPosition(row)) === wanted;
      });
      // A positioned payout is authoritative. Never use another
      // position as a substitute for the selected report role.
      if (positioned.length) eligible = matching;
    }
    if (!eligible.length) return { rows: [], record: null };
    var latest = Math.max.apply(null, eligible.map(key));
    var same = eligible.filter(function (row) {
      return key(row) === latest;
    });
    same.sort(function (a, b) {
      return (Number(a.lan) || 0) - (Number(b.lan) || 0);
    });
    var record = Object.assign({}, same[same.length - 1]);
    ["sotien", "bhxh", "congdoan", "thuetncn", "giamtrukhac"].forEach(
      function (field) {
        record[field] = same.reduce(function (total, row) {
          return total + (Number(row[field]) || 0);
        }, 0);
      },
    );
    return { rows: same, record: record };
  },

  provinceGroups: function (work, fallback) {
    var groups = new Map(),
      report = this;
    (work || []).forEach(function (row) {
      var province = String(row.tenthitruong || fallback || "").trim();
      if (!province) province = "Chưa xác định tỉnh/thị trường";
      var id = report.key(province);
      if (!groups.has(id)) groups.set(id, { name: province, rows: [] });
      groups.get(id).rows.push(row);
    });
    return Array.from(groups.values());
  },

  allocateNumber: function (value, ratio, last, state, field) {
    if (typeof value !== "number" || !Number.isFinite(value)) return value;
    if (last) return value - (state[field] || 0);
    var allocated = Math.round(value * ratio);
    state[field] = (state[field] || 0) + allocated;
    return allocated;
  },

  allocateObject: function (source, ratio, last, state, prefix) {
    var result = {};
    Object.keys(source || {}).forEach(function (field) {
      result[field] = this.allocateNumber(
        source[field],
        ratio,
        last,
        state,
        prefix + "." + field,
      );
    }, this);
    return result;
  },

  splitProvinceRows: function (row, work, fallback) {
    var groups = this.provinceGroups(work, fallback);
    if (groups.length <= 1) {
      if (groups.length) row.province = groups[0].name;
      return [row];
    }
    var report = this,
      totalWork = groups.reduce(function (total, group) {
        return total + report.attendanceSummary(group.rows);
      }, 0),
      state = {},
      result = [];
    groups.forEach(function (group, index) {
      var groupWork = group.rows,
        groupTotal = report.attendanceSummary(groupWork),
        ratio = totalWork > 0 ? groupTotal / totalWork : 1 / groups.length,
        last = index === groups.length - 1,
        part = Object.assign({}, row);
      part.province = group.name;
      part.locations = (row.locations || []).filter(function (location) {
        return groupWork.some(function (item) {
          return report.key(item.madiemban) === report.key(location.madiemban);
        });
      });
      part.attendance = groupWork.length
        ? { target: report.CONG_CHUAN, total: groupTotal }
        : null;
      if (row.payroll) {
        var pay = Object.assign({}, row.payroll);
        pay.gt = report.allocateObject(
          row.payroll.gt,
          ratio,
          last,
          state,
          "gt",
        );
        pay.tru = report.allocateObject(
          row.payroll.tru,
          ratio,
          last,
          state,
          "tru",
        );
        pay.cty = report.allocateObject(
          row.payroll.cty,
          ratio,
          last,
          state,
          "cty",
        );
        pay.phucap = report.allocateObject(
          row.payroll.phucap,
          ratio,
          last,
          state,
          "phucap",
        );
        pay.inputs = report.allocateObject(
          row.payroll.inputs,
          ratio,
          last,
          state,
          "inputs",
        );
        pay.inputs.congTong = groupTotal;
        pay.k = Object.assign({}, row.payroll.k);
        ["k1", "k3", "k4", "k5", "k6", "k7"].forEach(function (field) {
          pay.k[field] = report.allocateNumber(
            row.payroll.k[field],
            ratio,
            last,
            state,
            "k." + field,
          );
        });
        pay.k.k2 = Math.min(report.CONG_CHUAN, groupTotal);
        part.payroll = pay;
        part.gross = report
          .allocateNumber(row.gross, ratio, last, state, "gross");
        part.other = report.allocateNumber(
          row.other,
          ratio,
          last,
          state,
          "other",
        );
        part.transferred = report.allocateNumber(
          row.transferred,
          ratio,
          last,
          state,
          "transferred",
        );
        part.deduction =
          (pay.tru.bhxh || 0) +
          (pay.tru.congdoan || 0) +
          (pay.tru.thuetncn || 0) +
          (part.other == null ? 0 : part.other);
        part.net = part.gross - part.deduction;
        part.cost =
          part.gross + (pay.cty.bhxh || 0) + (pay.cty.congdoan || 0);
      }
      result.push(part);
    });
    return result;
  },

  cachedSelect: function (data) {
    var self = this,
      indexes = {};
    return function (table, options) {
      var where = options && options.where,
        rows = data[table];
      if (!rows && table === "phuluchd") rows = data[table] = [];
      if (!rows) throw new Error("Chưa nạp bảng " + table + ".");
      if (!where) return Promise.resolve(rows);
      var filters = Array.isArray(where[0]) ? where : [where];
      filters.forEach(function (filter, index) {
        var field = filter[0],
          op = filter[1],
          value = filter[2];
        if (op !== "=" && op !== "in")
          throw new Error("Bộ lọc chưa hỗ trợ: " + op);
        if (index === 0) {
          var name = table + "." + field;
          if (!indexes[name]) indexes[name] = self.index(data[table], field);
          var ids = new Set((op === "in" ? value : [value]).map(self.key));
          rows = Array.from(ids).flatMap(function (id) {
            return indexes[name].get(id) || [];
          });
        } else {
          var keys = new Set((op === "in" ? value : [value]).map(self.key));
          rows = rows.filter(function (row) {
            return keys.has(self.key(row[field]));
          });
        }
      });
      return Promise.resolve(rows);
    };
  },

  buildModel: async function (data, filters) {
    var self = this,
      key = self.key,
      engine = self.createPayrollEngine(self.cachedSelect(data));
    var people = self.index(data.ba_ungvien, "manhanvien");
    var attendance = self.index(
      data.reportChamcong || data.chamcong,
      "manhanvien",
    );
    var transfers = self.index(data.diluong, "manhanvien");
    var positions = self.index(data.vitrilv, "mavitrilv");
    var markets = self.index(data.khuvuc, "makhuvuc");
    var points = self.index(data.diemban, "madiemban");
    var managers = self.index(data.chucvuhabeco, "makhuvuc");
    var rows = [],
      ids = new Map();
    data.employees.forEach(function (ma) {
      if (key(ma)) ids.set(key(ma), ma);
    });
    var cutoff =
      filters.year + "-" + String(filters.month).padStart(2, "0") + "-15";
    function sum(records, field) {
      return records.reduce(function (total, row) {
        return total + (Number(row[field]) || 0);
      }, 0);
    }

    for (var entry of ids) {
      var id = entry[0],
        code = entry[1];
      var profiles = people.get(id) || [];
      var profile =
        profiles.find(function (p) {
          return p.status === "OFFICIAL";
        }) ||
        profiles[0] ||
        {};
      // The cohort can be seeded by diluong, whose code may differ in
      // case or surrounding whitespace from ba_ungvien.  Use the
      // employee master value for the payslip queries; the indexes
      // above remain keyed by the normalized code.
      var salaryCode = String(profile.manhanvien || code || "").trim();
      var work = attendance.get(id) || [];
      if (!work.length && !filters.includeNoAttendance) continue;
      var selection, error;
      try {
        selection = await engine.timMucLuong(
          salaryCode,
          filters.year,
          filters.month,
          filters.role,
        );
      } catch (failure) {
        error = failure.message;
        selection = failure.selection || {};
      }
      if (selection.doitac && key(selection.doitac) !== key(self.partner))
        continue;
      var area =
        selection.khuvuc || profile.makhuvuc || (work[0] || {}).makhuvuc;
      var role = selection.vitri || profile.vitrilv;
      if (filters.role && key(role) !== key(filters.role)) continue;
      var transfer = self.latestTransfer(
        transfers.get(id) || [],
        filters.year,
        filters.month,
        role,
      );
      var payout = transfer.rows;
      var payoutRecord = transfer.record;

      var position = (positions.get(key(role)) || [])[0] || {};
      var market = (markets.get(key(area)) || [])[0] || {};
      // Domain 1201 contains vung values, as in MS02/MS03, rather than makhuvuc codes.
      var regions = work
        .map(function (w) {
          return w.vung;
        })
        .filter(function (v) {
          return key(v);
        });
      if (!regions.length && key(market.vung)) regions.push(market.vung);
      if (
        filters.area &&
        !regions.some(function (v) {
          return key(v) === key(filters.area);
        })
      )
        continue;
      var assigned = (managers.get(key(area)) || []).filter(function (m) {
        return (
          (!m.ngaybatdau || engine.ngayISO(m.ngaybatdau) <= cutoff) &&
          (!m.ngayketthuc || engine.ngayISO(m.ngayketthuc) >= cutoff)
        );
      });
      var manager =
        assigned.find(function (m) {
          return key(m.machucvu) === "TF";
        }) ||
        assigned.find(function (m) {
          return key(m.machucvu) === "TL";
        }) ||
        {};
      var locations = Array.from(
        new Set(
          work
            .map(function (w) {
              return key(w.madiemban);
            })
            .filter(Boolean),
        ),
      ).map(function (p) {
        return (points.get(p) || [])[0] || { tendiemban: p };
      });
      var row = {
        code: code,
        name: profile.hoten || code,
        role: role || "",
        position: position.tenvitrilv || role || "Chưa có vị trí",
        area: market.tenkhuvuc || area || "",
        province: Array.from(
          new Set(
            work
              .map(function (w) {
                return w.tenthitruong;
              })
              .filter(Boolean),
          ),
        ).join(" · "),
        manager: manager.hoten || "",
        locations: locations,
        transferred: payoutRecord ? Number(payoutRecord.sotien) || 0 : null,
        attendance: work.length
          ? {
              target: self.CONG_CHUAN,
              total: self.attendanceSummary(work),
            }
          : null,
        warnings: [],
      };
      row.warnings = row.warnings.concat(data.warnings || []);
      if (payout.length > 1)
        row.warnings.push(
          "Có " +
            payout.length +
            " dòng đi lương. Số ghi nhận là tổng sotien theo cách của phiếu cá nhân.",
        );
      if (
        payoutRecord &&
        (Number(payoutRecord.nam) !== Number(filters.year) ||
          Number(payoutRecord.thang) !== Number(filters.month))
      ) {
        row.warnings.push(
          "Đang dùng bản đi lương gần nhất tháng " +
            payoutRecord.thang +
            "/" +
            payoutRecord.nam +
            ".",
        );
      }
      if (!work.length) {
        row.warnings.push("Kỳ này chưa có dữ liệu chấm công/điểm bán.");
        row.pending = true;
      }
      if (!selection.doitac) {
        row.warnings.push("Chưa xác nhận được đối tác từ hợp đồng trong kỳ.");
        row.pending = true;
      }
      if (!payoutRecord) {
        row.warnings.push(
          "Chưa có dữ liệu đi lương trong kỳ; các khoản đã chuyển và giảm trừ khác để trống.",
        );
        row.pending = true;
      }
      if (error) row.error = error;
      if (!error && selection.bang && selection.muc) {
        try {
          row.salarySource = {
            idbangluong: selection.bang.idbangluong,
            idmucluong: selection.muc.idmucluong ?? selection.muc.id ?? null,
            phisinhhoat: selection.bang.phisinhhoat,
            mavitrilv: selection.vitri,
          };
          var pay = await engine.tinhLuong(
            salaryCode,
            { nam: filters.year, thang: filters.month },
            selection,
          );
          row.warnings = row.warnings.concat(pay.canh);
          var label = role + " " + row.position;
          if (
            /moving/i.test(label) &&
            /tacphong|k7/i.test(String(selection.muc.kpi || ""))
          ) {
            row.warnings.push(
              "KPI tác phong đang dùng 100 điểm mặc định của phiếu cá nhân.",
            );
            row.pending = true;
          }
          if (/(^|[\s_])TF(?=$|[\s_])|task[\s_]*force/i.test(label)) {
            row.warnings.push(
              "Chưa có danh sách đội TF theo kỳ. KPI đang dùng số liệu cá nhân.",
            );
            row.pending = true;
          }
          if (
            !selection.hd.ngaybatdau ||
            !(Number(selection.hd.loaihopdong) > 0)
          )
            row.pending = true;
          if (pay.thieuKet.length) {
            row.warnings.push("Thiếu quy đổi két: " + pay.thieuKet.join(", "));
            row.pending = true;
          }
          // A blank tax cell means that this salary level does not
          // configure TNCN. It is not a broken formula; only report
          // a tax entry when the cell actually contained a formula.
          var formulaIssues = Object.entries(pay.chuaAD).filter(
            function (entry) {
              return entry[0] !== "thuetncn" || pay.taxFormulaConfigured;
            },
          );
          if (formulaIssues.length) {
            var source = row.salarySource;
            row.warnings.push(
              "Cần đối soát bảng lương " +
                source.idbangluong +
                ", mức lương " +
                (source.idmucluong ?? source.mavitrilv) +
                ". " +
                formulaIssues
                  .map(function (entry) {
                    return entry[0] + " " + entry[1];
                  })
                  .join(", "),
            );
            row.pending = true;
          }
          row.payroll = pay;
          row.gross = sum(
            pay.thu.map(function (item) {
              return { amount: pay.gt[item[0]] };
            }),
            "amount",
          );
          row.other = payoutRecord
            ? Number(payoutRecord.giamtrukhac) || 0
            : null;
          row.deduction =
            sum([pay.tru], "bhxh") +
            sum([pay.tru], "congdoan") +
            sum([pay.tru], "thuetncn") +
            (row.other == null ? 0 : row.other);
          row.net = row.gross - row.deduction;
          row.cost = row.gross + (pay.cty.bhxh || 0) + (pay.cty.congdoan || 0);
        } catch (failure) {
          row.error = failure.message;
        }
      }
      self.splitProvinceRows(row, work, market.vung).forEach(function (part) {
        rows.push(part);
      });
    }
    rows.sort(function (a, b) {
      return (
        a.position.localeCompare(b.position, "vi") ||
        a.area.localeCompare(b.area, "vi") ||
        a.name.localeCompare(b.name, "vi") ||
        String(a.code).localeCompare(String(b.code))
      );
    });
    return { rows: rows, filters: filters };
  },

  runReport: async function () {
    if (this.busy) return;
    var filters = {
      year: Number(document.getElementById("ms06Year").value),
      month: Number(document.getElementById("ms06Month").value),
      area: document.getElementById("ms06Area").value,
      areaLabel:
        document.getElementById("ms06Area").selectedOptions[0]?.textContent ||
        "",
      role: document.getElementById("ms06Role").value,
      includeNoAttendance: !!(
        document.getElementById("ms06IncludeNoAttendance") || {}
      ).checked,
    };
    if (
      !Number.isInteger(filters.year) ||
      filters.year < 1900 ||
      filters.year > 9999 ||
      !Number.isInteger(filters.month) ||
      filters.month < 1 ||
      filters.month > 12
    ) {
      NUT.notify("Nhập tháng và năm hợp lệ.", "yellow");
      return;
    }
    var win = window.open("", "_blank");
    if (!win) {
      NUT.notify("Không có dữ liệu báo cáo", "yellow");
      return;
    }
    win.document.body.textContent = "Đang tải dữ liệu MS06…";
    this.busy = true;
    try {
      var model = await this.buildModel(
        await this.loadData(filters.year, filters.month),
        filters,
      );
      // if (win.closed) return;
      var template =
        "site/" + n$.user.siteid + "/" + n$.app.appid + "/" + this.template;
      await this.openTemplate(win, template + "?v=" + Date.now(), model);
      // NUT.w2popup.close();
    } catch (error) {
      if (!win.closed) win.close();
      NUT.notify("MS06 · " + error.message, "red");
    } finally {
      this.busy = false;
    }
  },

  openTemplate: function (win, path, model) {
    return new Promise(function (resolve, reject) {
      var deadline = Date.now() + 15000;
      var timer = setInterval(function () {
        try {
          if (win.closed) throw new Error("Đã đóng cửa sổ báo cáo.");
          if (typeof win.renderMonthlyMS06 === "function") {
            clearInterval(timer);
            win.renderMonthlyMS06(model);
            resolve();
          } else if (Date.now() >= deadline) {
            throw new Error("Không tải được mẫu " + path + ".");
          }
        } catch (error) {
          clearInterval(timer);
          reject(error);
        }
      }, 100);
      win.location.replace(new URL(path, document.baseURI).href);
    });
  },

  // Giữ công thức của Hrmsbaocaophieuluongnv.js trong bản build.
  // Mỗi báo cáo dùng một bộ dữ liệu đã tải theo lô, độc lập với popup phiếu cá nhân.
  createPayrollEngine: function (select) {
    var reportPartner = this.partner;
    var engine = {
      sel: select,
      // Công thức tính theo cấu hình mức lương đã chọn. Ô trống không phát sinh khoản.
      //   Viết "tên(giá)" để ghi rõ giá, vd tiensinhnhat(200000). Ô bhxh, congdoan: nv = nhân viên đóng, cty = công ty đóng.
      //   Hàm: MIN MAX ROUND ABS IF AND OR, nhận kiểu Excel (=, <>, %, ;).
      // Biến hay dùng: luongcoban, ngaycong, ngayphep, tyledat, thamnien, thangsinh, thang, tongthu, bhxh,
      //   loaihd (1 Không thời hạn, 2 Có thời hạn, 3 Giao khoán, 4 Dịch vụ, 5 Thử việc), pckhongthue, pcbhxh, pc_<mã phụ cấp>,
      //   songuoiphuthuoc, luongngay, songaynghile, songaylamle, hesole, songayle
      BIEN_KPI: {
        congchuan: "k1",
        ngaycong: "k2",
        khoan: "k3",
        thucdat: "k4",
        khoantd: "k5",
        thucdattd: "k6",
        tacphong: "k7",
        tyledat: "k8",
        tyletd: "k9",
      },
      CONG_CHUAN: 26,
      DIEM_TAC_PHONG: 100,
      MA_PHEP: "KL",
      MA_LE: ["LE", "TET", "NGHIBU", "NGHICTY"],
      HE_SO_LE: 3, // hệ số ngày lễ mặc định
      LE_THANG: 1, // làm đủ số tháng này mới được hưởng ngày lễ
      GIAM_TRU_BAN_THAN: 15500000,
      GIAM_TRU_NPT: 6200000,
      THANG_HD_NGAN: 3,
      CONG_THUC: {
        tntt: "tongthu-pckhongthue-bhxh-giamtrubanthan-songuoiphuthuoc*giamtrunpt",
        thuetncn:
          "chiuthue=tongthu-pckhongthue; tntt=chiuthue-bhxh-giamtru(15500000)-songuoiphuthuoc*npt(6200000); " +
          "thuetncn=bhxh>0&&sothanghd>=3?MAX(0,tntt*5%,tntt*10%-500000,tntt*20%-3500000,tntt*30%-9500000,tntt*35%-14500000):(chiuthue<5000000?0:chiuthue*10%)",
      },
      DIEN_THOAI: /điện\s*thoại|dien\s*thoai|dienthoai|4g/i,
      AN_CA: /ăn\s*ca|an\s*ca|anca|ăn\s*trưa|an\s*trua/i,
      CONG_TAC: /công\s*tác\s*phí|cong\s*tac\s*phi|congtacphi/i,
      PART_TIME: /part/i,

      // Tách các bước theo dấu ";" nằm ngoài ngoặc
      tachCau: function (bt) {
        var s = String(bt == null ? "" : bt)
            .trim()
            .replace(/^=/, ""),
          cau = [],
          sau = 0,
          dau = 0;
        for (var i = 0; i < s.length; i++) {
          var c = s.charAt(i);
          if (c === "(") sau++;
          else if (c === ")") sau--;
          else if (c === ";" && sau <= 0) {
            cau.push(s.slice(dau, i));
            dau = i + 1;
          }
        }
        cau.push(s.slice(dau));
        return cau
          .map(function (x) {
            return x.trim();
          })
          .filter(Boolean);
      },

      ctCut: function (o) {
        var s = String(o).trim(),
          sau = 0;
        for (var i = 0; i < s.length; i++) {
          var c = s.charAt(i);
          if (c === "(") sau++;
          else if (c === ")") sau--;
        }
        return sau !== 0 || /[?:+\-*\/(<>=,;&|]$/.test(s.replace(/;\s*$/, ""));
      },

      // Tính công thức nhiều bước, trả về các biến đã tính và giá trị bước cuối
      tinhKhoi: function (bt, V) {
        var me = engine,
          cau = me.tachCau(bt);
        if (!cau.length) return null;
        var S = Object.assign({}, V),
          gan = {},
          cuoi = null,
          doi = { nhanvien: "nv", congty: "cty" };
        for (var j = 0; j < cau.length; j++) {
          var m = cau[j].match(/^([a-z_]\w*)\s*=(?!=)([\s\S]*)$/i),
            ten = m && m[1].toLowerCase();
          // một bước "x = …" với x là biến sẵn có thì hiểu là so sánh
          if (
            m &&
            cau.length === 1 &&
            Object.prototype.hasOwnProperty.call(V, ten) &&
            !doi[ten] &&
            ten !== "nv" &&
            ten !== "cty"
          )
            m = null;
          var v = me.tinhCT1(m ? m[2] : cau[j], S);
          if (v === null) return null;
          if (m) {
            ten = doi[ten] || ten;
            S[ten] = v;
            gan[ten] = 1;
          }
          cuoi = v;
        }
        return { S: S, gan: gan, cuoi: cuoi };
      },

      tinhCT: function (bt, V) {
        var r = engine.tinhKhoi(bt, V);
        return r ? r.cuoi : null;
      },

      tinhCT1: function (bt, V) {
        var me = engine,
          ten = {},
          sai = false;
        Object.keys(me.BIEN_KPI).forEach(function (t) {
          ten[me.BIEN_KPI[t]] = t;
        });
        bt = String(bt == null ? "" : bt)
          .trim()
          .replace(/&amp;/gi, "&")
          .replace(/&gt;/gi, ">")
          .replace(/&lt;/gi, "<")
          .replace(/&ge;/gi, ">=")
          .replace(/&le;/gi, "<=")
          .replace(/&nbsp;/gi, " ")
          .replace(/[≥]/g, ">=")
          .replace(/[≤]/g, "<=")
          .replace(/[≠]/g, "!=")
          .replace(/％/g, "%")
          .replace(/\u00a0/g, " ")
          .replace(/^=/, "")
          .replace(/;\s*$/, "")
          .replace(/(\d),(\d+)(?=\s*%)/g, "$1.$2") // 10,5% → 10.5%
          .replace(/;/g, ",")
          .replace(/\bMath\./gi, "");
        if (!bt) return null;
        // "tên(giá)": chỉ lấy giá trong ngoặc
        bt = bt.replace(/\b([a-z_]\w*)\s*\(/gi, function (s, w) {
          return /^(min|max|round|if|and|or|abs)$/i.test(w) ? s : "(";
        });
        bt = bt
          .replace(/(\d+(?:\.\d+)?)\s*%/g, "($1/100)")
          .replace(/<>/g, "!=")
          .replace(/([^<>=!])=(?!=)/g, "$1==");
        bt = bt.replace(/\b[a-z_]\w*\b/gi, function (w) {
          var t = w.toLowerCase();
          if (/^(min|max|round|if|and|or|abs)$/.test(t)) return "F." + t;
          if (ten[t]) t = ten[t];
          if (Object.prototype.hasOwnProperty.call(V, t)) return "V." + t;
          sai = true;
          return w;
        });
        if (
          sai ||
          /[^\d\s.+\-*\/()?:<>=!&|,]/.test(bt.replace(/\b[FV]\.\w+/g, ""))
        )
          return null;
        var F = {
            min: Math.min,
            max: Math.max,
            abs: Math.abs,
            round: function (x, d) {
              var m = Math.pow(10, Number(d) || 0);
              return Math.round(x * m) / m;
            },
            if: function (c, a, b) {
              return c ? a : b;
            },
            and: function () {
              return [].every.call(arguments, Boolean);
            },
            or: function () {
              return [].some.call(arguments, Boolean);
            },
          },
          v;
        try {
          v = Number(eval("(" + bt + ")"));
        } catch (e) {
          return null;
        }
        return isFinite(v) ? v : null;
      },

      tinhKPI: function (ct, V) {
        var me = engine,
          kq = { gt: {}, loi: [] };
        me.tachCau(ct).forEach(function (p, i) {
          var m = p.match(/^kpi\s*([1-4])\s*=(?!=)([\s\S]*)$/i);
          var key = "kpi" + (m ? Number(m[1]) : i + 1);
          var v = me.tinhCT(m ? m[2] : p, V);
          if (
            v === null ||
            (i >= 4 && !m) ||
            Object.prototype.hasOwnProperty.call(kq.gt, key)
          ) {
            kq.loi.push(key);
          } else {
            kq.gt[key] = Math.max(0, Math.round(v));
          }
        });
        return kq;
      },

      // TODO TF: trả về các NVTT do TF quản lý để cộng khoán/sản lượng khu vực; tạm thời chỉ chính nhân viên
      dsNhanVienSanLuong: function (ma, vitri) {
        return Promise.resolve([ma]);
      },

      ngayISO: function (v) {
        if (!v) return "";
        var s = String(v),
          pad = function (x) {
            return (x < 10 ? "0" : "") + x;
          };
        if (/T.*(Z|[+-]\d\d:?\d\d)$/i.test(s)) {
          var d = new Date(s);
          if (!isNaN(d))
            return (
              d.getFullYear() +
              "-" +
              pad(d.getMonth() + 1) +
              "-" +
              pad(d.getDate())
            );
        }
        return s.substring(0, 10);
      },
      congThang: function (s, n, ngayCuoi) {
        var a = String(s).split("-").map(Number),
          d = new Date(a[0], a[1] - 1 + Number(n || 0), a[2]);
        if (ngayCuoi && d.getDate() !== a[2])
          d = new Date(a[0], a[1] + Number(n || 0), 0);
        var pad = function (x) {
          return x < 10 ? "0" + x : String(x);
        };
        return (
          d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate())
        );
      },
      oCo: function (v) {
        return v != null && String(v).trim() !== "";
      },
      ctNguon: function (ma, muc) {
        var o = muc && muc[ma];
        if (!engine.oCo(o)) return engine.CONG_THUC[ma];
        return engine.ctCut(o) ? null : o;
      },

      // Số ngày phép có lương tối đa theo ô hotroluong (null nếu ô là công thức khác)
      soNgayPhep: function (muc) {
        var s = String(muc && muc.hotroluong != null ? muc.hotroluong : "")
          .trim()
          .replace(/^=/, "")
          .replace(/;\s*$/, "")
          .replace(/^(hotroluong|ngayphep)\s*=\s*/i, "")
          .replace(/\s+/g, "")
          .replace(/(\d),(\d)/g, "$1.$2");
        if (!s) return 0;
        var m = s.match(/^(?:\d+(?:\.\d+)?)$/)
          ? [0, s]
          : s.match(
              /^min\((?:ngayphep[,;](\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)[,;]ngayphep)\)$/i,
            );
        return m ? Number(m[1] || m[2]) : null;
      },

      // Hợp đồng, bảng lương, mức lương của nhân viên trong tháng (dùng chung với màn xin nghỉ phép)
      timMucLuong: async function (ma, nam, thang, preferredRole) {
        var me = engine,
          sel = me.sel,
          ngay = me.ngayISO;
        var pad = function (x) {
          return (x < 10 ? "0" : "") + x;
        };
        nam = Number(nam);
        thang = Number(thang);
        var dau = nam + "-" + pad(thang) + "-01",
          cuoi =
            nam +
            "-" +
            pad(thang) +
            "-" +
            pad(new Date(nam, thang, 0).getDate());
        var r = await Promise.all([
          sel("ba_ungvien", {
            select: "mauv,manhanvien,status,vitrilv,makhuvuc",
            where: ["manhanvien", "=", ma],
          }),
          null,
          sel("bangluong", {
            select: "idbangluong,tungay,denngay,madoitac,phisinhhoat",
            limit: 1000,
          }),
        ]);
        if (r[0] === null || r[2] === null)
          throw new Error(
            "Không đọc được dữ liệu tính lương (" + me.loiDoc + ").",
          );
        // ba_hopdong.manhanvien lưu ID ứng viên (ba_ungvien.mauv), không phải mã nhân viên
        var dsMauv = r[0]
          .map(function (x) {
            return x.mauv;
          })
          .filter(function (x) {
            return x != null && x !== "";
          })
          .map(Number);
        r[1] = dsMauv.length
          ? await sel("ba_hopdong", {
              select:
                "idhopdong,ngaybatdau,ngayketthuc,vitrilv,makhuvuc,loaihopdong",
              limit: 1000,
              where: ["manhanvien", "in", dsMauv],
            })
          : [];
        if (r[1] === null)
          throw new Error("Không đọc được hợp đồng (" + me.loiDoc + ").");
        var uv =
          r[0].filter(function (x) {
            return x.status === "OFFICIAL";
          })[0] ||
          r[0][0] ||
          {};
        // Hợp đồng tính lương
        var hdAll = r[1].filter(function (h) {
          var b = ngay(h.ngaybatdau);
          return b && b <= cuoi;
        });
        var conHan = function (h) {
          var k = ngay(h.ngayketthuc);
          return !k || k >= dau ? 1 : 0;
        };
        var hdThang = hdAll.filter(conHan);
        // The employee profile is the canonical position source.
        // Contracts provide a fallback only when the profile is blank.
        var hd = hdThang.length
          ? hdThang.slice().sort(function (a, b) {
              return (
                conHan(b) - conHan(a) ||
                (ngay(b.ngaybatdau) < ngay(a.ngaybatdau) ? -1 : 1)
              );
            })[0] || {}
          : {};
        var vitri = uv.vitrilv || hd.vitrilv,
          khuvuc = hd.makhuvuc || uv.makhuvuc || "",
          doitac = reportPartner;
        function selectionError(message) {
          var error = new Error(message);
          error.selection = { vitri: vitri, khuvuc: khuvuc, doitac: doitac };
          return error;
        }
        if (!vitri) {
          throw selectionError(
            "Chưa có vị trí làm việc cho mã " +
              ma +
              " trong kỳ " +
              thang +
              "/" +
              nam +
              "; không đọc được ba_hopdong.vitrilv hoặc ba_ungvien.vitrilv.",
          );
        }

        // Bảng lương, mức lương
        var kv = khuvuc
          ? await sel("khuvuc", {
              select: "makhuvuc,tenkhuvuc,phisinhhoat",
              where: ["makhuvuc", "=", khuvuc],
            })
          : [];
        if (kv === null)
          throw new Error("Không đọc được khu vực (" + me.loiDoc + ").");
        var coPSH = function (x) {
          return x && x.phisinhhoat != null && x.phisinhhoat !== "";
        };
        var mucPSH = function (x) {
          return coPSH(x) ? Number(x.phisinhhoat) : 0;
        };
        var psh = mucPSH(kv[0]);
        if (![0, 1].includes(psh))
          throw selectionError("Mức hỗ trợ khu vực không hợp lệ.");
        var tenPSH = "Mức " + psh;
        var tenKV = (kv[0] && kv[0].tenkhuvuc) || khuvuc || "chưa có khu vực";
        var bl = r[2]
          .filter(function (b) {
            return (
              MonthlyMS06Report.isChot(b) &&
              (!ngay(b.tungay) || ngay(b.tungay) <= cuoi) &&
              (!ngay(b.denngay) || ngay(b.denngay) >= dau) &&
              (!doitac || !b.madoitac || b.madoitac === doitac)
            );
          })
          .filter(function (b) {
            return mucPSH(b) === psh;
          })
          .sort(function (a, b) {
            return (
              coPSH(b) - coPSH(a) ||
              ngay(b.tungay).localeCompare(ngay(a.tungay))
            );
          });
        if (!bl.length)
          throw selectionError(
            "Không có bảng lương " +
              tenPSH +
              " hiệu lực tháng " +
              thang +
              "/" +
              nam +
              " (khu vực " +
              tenKV +
              ").",
          );
        var ml = await sel("mucluong", {
          where: [
            ["mavitrilv", "=", vitri],
            [
              "idbangluong",
              "in",
              bl.map(function (b) {
                return b.idbangluong;
              }),
            ],
          ],
        });
        if (ml === null) throw new Error("Không đọc được mức lương.");
        var bangKhop = bl.filter(function (b) {
          return ml.some(function (m) {
            return String(m.idbangluong) === String(b.idbangluong);
          });
        });
        var bang = bangKhop.slice().sort(function (a, b) {
          return Number(a.idbangluong) - Number(b.idbangluong);
        })[0];
        if (!bang)
          throw selectionError(
            "Chưa khai mức lương cho vị trí " +
              vitri +
              " trong bảng lương " +
              tenPSH +
              " hiệu lực tháng " +
              thang +
              "/" +
              nam +
              " (khu vực " +
              tenKV +
              ").",
          );
        var mucKhop = ml
          .filter(function (m) {
            return String(m.idbangluong) === String(bang.idbangluong);
          })
          .sort(function (a, b) {
            return (
              Number(a.idmucluong ?? a.id ?? 0) -
              Number(b.idmucluong ?? b.id ?? 0)
            );
          });
        var muc = mucKhop[0];
        // ngày vào làm đầu tiên, dùng tính thâm niên
        var batDauSom =
          hdAll
            .map(function (h) {
              return ngay(h.ngaybatdau);
            })
            .sort()[0] || ngay(hd.ngaybatdau);
        return {
          uv: r[0],
          hd: hd,
          hdThang: hdThang,
          batDauSom: batDauSom,
          vitri: vitri,
          khuvuc: khuvuc,
          doitac: doitac,
          bang: bang,
          muc: muc,
        };
      },

      // Tính lương
      tinhLuong: async function (ma, rec, selection) {
        var me = engine,
          sel = me.sel;
        var n = function (v) {
          return Number(v) || 0;
        };
        var bit = function (v) {
          return (
            v === true ||
            v === 1 ||
            v === "1" ||
            String(v).toLowerCase() === "true"
          );
        };
        var pad = function (x) {
          return (x < 10 ? "0" : "") + x;
        };
        var ngay = function (v) {
          if (!v) return "";
          var s = String(v);
          if (/T.*(Z|[+-]\d\d:?\d\d)$/i.test(s)) {
            var d = new Date(s);
            if (!isNaN(d))
              return (
                d.getFullYear() +
                "-" +
                pad(d.getMonth() + 1) +
                "-" +
                pad(d.getDate())
              );
          }
          return s.substring(0, 10);
        };
        var nam = Number(rec.nam),
          thang = Number(rec.thang),
          cuoiD = new Date(nam, thang, 0);
        var dau = nam + "-" + pad(thang) + "-01",
          cuoi = nam + "-" + pad(thang) + "-" + pad(cuoiD.getDate());
        // chamcong.ngay chỉ lưu số ngày trong tháng (1..31) → ghép năm/tháng để khớp với bảng ngayle
        var ngayCC = function (v) {
          var s = String(v == null ? "" : v).trim();
          return /^\d{1,2}$/.test(s)
            ? nam + "-" + pad(thang) + "-" + pad(Number(s))
            : ngay(s);
        };
        var canh = [];

        // Đọc công từ view và đối chiếu với các lượt chấm gốc cùng kỳ.
        var whereCC = [
          ["manhanvien", "=", ma],
          ["nam", "=", nam],
          ["thang", "=", thang],
        ];
        var r = await Promise.all([
          selection || me.timMucLuong(ma, nam, thang),
          sel("chamcong_v", { where: whereCC }),
          sel("ngayle", { limit: 1000 }),
          sel("chamcong", { where: whereCC }),
        ]);
        if (
          r.slice(1).some(function (rows) {
            return !Array.isArray(rows);
          })
        ) {
          throw new Error("Không đọc đủ dữ liệu chấm công hoặc ngày lễ.");
        }
        var ML = r[0],
          hd = ML.hd,
          vitri = ML.vitri,
          muc = ML.muc,
          bang = ML.bang;
        var congTheoId = new Map();
        var maChamCong = function (value) {
          return String(value ?? "")
            .trim()
            .toUpperCase();
        };
        r[1].forEach(function (c) {
          var id = String(c.idchamcong ?? "").trim();
          var rawCong = c.cong;
          var cong =
            typeof rawCong === "number" ||
            (typeof rawCong === "string" && rawCong.trim())
              ? Number(rawCong)
              : NaN;
          var d = ngayCC(c.ngay);
          if (
            !id ||
            ![0, 0.5, 1].includes(cong) ||
            d < dau ||
            d > cuoi ||
            !/^\d{4}-\d{2}-\d{2}$/.test(d)
          ) {
            throw new Error(
              "Cần đối soát ngày công: dữ liệu chamcong_v không hợp lệ (ID " +
                (id || "trống") +
                ").",
            );
          }
          var code = maChamCong(c.chamcong);
          var previous = congTheoId.get(id);
          if (
            previous &&
            (previous.cong !== cong ||
              previous.ngay !== d ||
              previous.chamcong !== code)
          ) {
            throw new Error(
              "Cần đối soát ngày công: chamcong_v trả dữ liệu khác nhau cho ID " +
                id +
                ".",
            );
          }
          congTheoId.set(id, { cong: cong, ngay: d, chamcong: code });
        });
        var cc = r[3].map(function (c) {
          var id = String(c.idchamcong ?? "").trim();
          var credit = congTheoId.get(id);
          if (!credit)
            throw new Error(
              "Cần đối soát ngày công: thiếu ID " +
                (id || "trống") +
                " trong chamcong_v.",
            );
          if (
            credit.ngay !== ngayCC(c.ngay) ||
            credit.chamcong !== maChamCong(c.chamcong)
          ) {
            throw new Error(
              "Cần đối soát ngày công: ngày hoặc mã chấm công lệch giữa bảng và view (ID " +
                id +
                ").",
            );
          }
          if (credit.cong > 0 && (!c.thoigianden || !c.thoigianve)) {
            throw new Error(
              "Cần đối soát ngày công: ID " +
                id +
                " thiếu giờ đến hoặc giờ về nhưng có công trong chamcong_v.",
            );
          }
          congTheoId.delete(id);
          return Object.assign({}, c, credit);
        });
        if (congTheoId.size) {
          throw new Error(
            "Cần đối soát ngày công: ID " +
              congTheoId.keys().next().value +
              " trong view thiếu dòng chấm công gốc.",
          );
        }
        if (!hd.ngaybatdau)
          canh.push(
            "Chưa có hợp đồng lao động hiệu lực tháng " +
              thang +
              "/" +
              nam +
              " nên không tính BHXH, Công đoàn, Sinh nhật và thâm niên = 0.",
          );
        else if (!(Number(hd.loaihopdong) > 0))
          canh.push(
            "Hợp đồng chưa khai loại hợp đồng nên không tính BHXH, Công đoàn.",
          );

        // Ngày công, ngày phép (P)
        var theoNgay = {};
        cc.forEach(function (c) {
          theoNgay[c.ngay] = (theoNgay[c.ngay] || 0) + c.cong;
        });
        var nc = Object.keys(theoNgay).reduce(function (s, d) {
          return s + Math.min(1, theoNgay[d]);
        }, 0);
        var ngayMa = function (ma2) {
          var ma = Array.isArray(ma2) ? ma2 : [ma2];
          ma = ma.map(function (x) {
            return String(x).trim().toUpperCase();
          });
          var d = {};
          cc.forEach(function (c) {
            if (
              ma.indexOf(
                String(c.chamcong || "")
                  .trim()
                  .toUpperCase(),
              ) >= 0
            )
              d[c.ngay] = 1;
          });
          return d;
        };
        var ngayPhep = Object.keys(ngayMa(me.MA_PHEP)).length;

        // Ngày lễ trong tháng theo bảng ngayle, chỉ tính khi đã làm đủ LE_THANG tháng; dsLe[ngày] = hệ số
        var hdTu = "",
          dsLe = {};
        if (ML.batDauSom) {
          var bs = ML.batDauSom.split("-").map(Number),
            du = new Date(bs[0], bs[1] - 1 + me.LE_THANG, bs[2]);
          if (du.getDate() !== bs[2])
            du = new Date(bs[0], bs[1] + me.LE_THANG, 0); // EDATE
          hdTu =
            du.getFullYear() +
            "-" +
            pad(du.getMonth() + 1) +
            "-" +
            pad(du.getDate());
        }
        r[2].forEach(function (x) {
          var tu = ngay(x.tungay),
            den = ngay(x.denngay) || tu;
          if (!tu) return;
          var heso =
            x.hesoluong == null || x.hesoluong === ""
              ? me.HE_SO_LE
              : Number(x.hesoluong) || 0;
          var a = tu.split("-").map(Number),
            d = new Date(a[0], a[1] - 1, a[2]);
          for (var i = 0; i < 400; i++, d.setDate(d.getDate() + 1)) {
            var k =
              d.getFullYear() +
              "-" +
              pad(d.getMonth() + 1) +
              "-" +
              pad(d.getDate());
            if (k > den || k > cuoi) break;
            if (k < dau || (hdTu && k < hdTu)) continue;
            dsLe[k] = Math.max(dsLe[k] || 0, heso);
          }
        });
        var maLe = ngayMa(me.MA_LE); // ngày chấm mã lễ/tết cũng tính là nghỉ lễ
        Object.keys(maLe).forEach(function (k) {
          if (!(k in dsLe)) dsLe[k] = me.HE_SO_LE;
        });
        var ngayLe = 0,
          congLeLam = 0,
          heSoLeLam = 0,
          congLeHeSo = 0;
        Object.keys(dsLe).forEach(function (k) {
          var cong = Math.min(1, theoNgay[k] || 0);
          ngayLe += 1 - cong;
          congLeLam += cong;
          congLeHeSo += cong * dsLe[k];
          heSoLeLam += cong * Math.max(0, dsLe[k] - 1);
        });

        // Thâm niên, số ngày làm việc (tính từ ngày vào làm đầu tiên)
        var batDau = ML.batDauSom || ngay(hd.ngaybatdau),
          thamNien = 0,
          ngayLam = 0,
          ngayBHXH = 0;
        if (batDau) {
          var b = batDau.split("-").map(Number),
            bd = new Date(b[0], b[1] - 1, b[2]),
            NGAY = 864e5;
          thamNien = Math.max(
            0,
            (nam - b[0]) * 12 +
              (thang - b[1]) -
              (cuoiD.getDate() < b[2] ? 1 : 0),
          ); // như DATEDIF(…,"m")
          var mot = new Date(b[0], b[1], b[2]);
          if (mot.getDate() !== b[2]) mot = new Date(b[0], b[1] + 1, 0); // EDATE(+1 tháng)
          ngayLam = Math.round((cuoiD - bd) / NGAY) + 1;
          ngayBHXH = Math.round((cuoiD - mot) / NGAY) + 1;
        }
        var sn = await sel("ba_ungvien", {
          select: "manhanvien,ngaysinh",
          where: ["manhanvien", "=", ma],
        });
        var ngaySinh = ngay(
            (
              (sn || []).filter(function (x) {
                return x.ngaysinh;
              })[0] || {}
            ).ngaysinh,
          ),
          thangSinh = ngaySinh ? Number(ngaySinh.substring(5, 7)) : 0;

        // Người phụ thuộc
        var dsUV = ML.uv
            .map(function (x) {
              return x.mauv;
            })
            .filter(function (x) {
              return x != null && x !== "";
            }),
          soNPT = 0;
        if (dsUV.length) {
          var npt = await sel("nguoiphuthuoc", {
            select: "nptid,mauv,hoten,ngaysinh,cccd",
            limit: 1000,
            where: ["mauv", "in", dsUV.map(Number)],
          });
          if (npt === null)
            throw new Error(
              "Không đọc được người phụ thuộc (" + me.loiDoc + ").",
            );
          var daCo = {};
          npt.forEach(function (p) {
            var khoa =
              String(p.cccd || "").trim() ||
              String(p.hoten || "")
                .trim()
                .toLowerCase() +
                "|" +
                ngay(p.ngaysinh) ||
              p.nptid;
            if (!daCo[khoa]) {
              daCo[khoa] = 1;
              soNPT++;
            }
          });
        }

        // Phụ cấp, khoán, sản lượng
        var dsNV = await me.dsNhanVienSanLuong(ma, vitri);
        var idHD = (ML.hdThang || [])
          .map(function (h) {
            return h.idhopdong;
          })
          .filter(function (x) {
            return x != null && x !== "";
          })
          .map(Number);
        var r2 = await Promise.all([
          sel("phucap", {
            where: [
              ["mavitrilv", "=", vitri],
              ["idbangluong", "=", bang.idbangluong],
            ],
          }),
          sel("loaiphucap", { limit: 1000 }),
          sel("vitrilv", {
            select: "mavitrilv,tenvitrilv",
            where: ["mavitrilv", "=", vitri],
          }),
          sel("chitieu", {
            select: "idchitieu",
            limit: 1000,
            where: [
              ["manhanvien", "in", dsNV],
              ["nam", "=", nam],
              ["thang", "=", thang],
            ],
          }),
          sel("chamcong", {
            select: "idchamcong,manhanvien,madiemban,nam,thang,ngay",
            limit: 5000,
            where: [
              ["manhanvien", "in", dsNV],
              ["nam", "=", nam],
              ["thang", "=", thang],
            ],
          }),
          idHD.length
            ? sel("phuluchd", {
                select: "phulucid,idhopdong,bhxh,congdoan,tungay,denngay",
                limit: 1000,
                where: ["idhopdong", "in", idHD],
              })
            : [],
        ]);
        if (
          r2.some(function (x) {
            return x === null;
          })
        )
          throw new Error("Không đọc được phụ cấp/sản lượng.");
        var idCT = r2[3].map(function (x) {
            return x.idchitieu;
          }),
          idCC = r2[4].map(function (x) {
            return x.idchamcong;
          });
        var r3 = await Promise.all([
          idCT.length
            ? sel("chitieu_ct", {
                select: "masanpham,soluong,trongdiem",
                limit: 5000,
                where: ["idchitieu", "in", idCT],
              })
            : [],
          idCC.length
            ? sel("chamcong_ct", {
                select: "idchamcong,masanpham,daucuoi,soluong",
                limit: 20000,
                where: ["idchamcong", "in", idCC],
              })
            : [],
        ]);
        if (
          r3.some(function (x) {
            return x === null;
          })
        )
          throw new Error("Không đọc được chỉ tiêu/sản lượng.");

        var td = {},
          khoan = 0,
          khoanTD = 0;
        r3[0].forEach(function (x) {
          khoan += n(x.soluong);
          if (bit(x.trongdiem)) {
            td[x.masanpham] = 1;
            khoanTD += n(x.soluong);
          }
        });
        var lan = {},
          ban = {};
        r3[1].forEach(function (x) {
          var key = x.idchamcong + "\u0001" + x.masanpham,
            it = lan[key] || (lan[key] = { sp: x.masanpham }),
            f = ["a", "c", "n"][Number(x.daucuoi)];
          if (f === "n") it.n = (it.n || 0) + Math.max(0, n(x.soluong));
          else if (f && it[f] == null) it[f] = Math.max(0, n(x.soluong));
        });
        Object.keys(lan).forEach(function (key) {
          var it = lan[key];
          if (it.c != null)
            ban[it.sp] =
              (ban[it.sp] || 0) + Math.max(0, n(it.a) + n(it.n) - it.c);
        });
        var dsSP = Object.keys(ban),
          ket = {};
        if (dsSP.length) {
          var sp = await sel("sanpham", {
            select: "masanpham,ket",
            limit: 5000,
            where: ["masanpham", "in", dsSP],
          });
          (sp || []).forEach(function (x) {
            ket[x.masanpham] = n(x.ket);
          });
        }
        var dat = 0,
          datTD = 0,
          thieuKet = [];
        dsSP.forEach(function (m) {
          if (!(ket[m] > 0)) thieuKet.push(m);
          var v = ket[m] > 0 ? n(ban[m]) / ket[m] : n(ban[m]);
          dat += v;
          if (td[m]) datTD += v;
        });
        var lam = function (v) {
          return Math.round(v * 100) / 100;
        };
        // Ngày công hiển thị / dùng cho KPI: không tính ngày đi làm lễ (đã trả ở Lễ tết), tối đa bằng công chuẩn
        var k = {
          k1: me.CONG_CHUAN,
          k2: Math.min(me.CONG_CHUAN, Math.max(0, nc - congLeLam)),
          k3: lam(khoan),
          k4: lam(dat),
          k5: lam(khoanTD),
          k6: lam(datTD),
          k7: me.DIEM_TAC_PHONG,
        };
        var pt = function (d, c) {
          return c > 0 ? Math.floor((d / c) * 10000 + 1e-6) / 100 : 0;
        };
        k.k8 = pt(dat, khoan);
        k.k9 = pt(datTD, khoanTD);

        // Tính các khoản
        var vt = r2[2][0] || {},
          partTime = me.PART_TIME.test(
            String(vitri) + " " + (vt.tenvitrilv || ""),
          );
        var CC = me.CONG_CHUAN,
          ncTinh = Math.min(nc, CC),
          thu = [],
          gt = {},
          chuaAD = {};
        var them = function (key, ten, v) {
          if (gt[key] == null) thu.push([key, ten]);
          gt[key] = (gt[key] || 0) + Math.round(v);
        };
        var lcb =
          n(muc.luongcoban) *
          (muc.hesoluong == null || muc.hesoluong === ""
            ? 1
            : n(muc.hesoluong));

        var V = {
          luongcoban: lcb,
          ngayphep: ngayPhep,
          ngayle: ngayLe,
          thamnien: thamNien,
          ngaylam: ngayLam,
          ngaybhxh: ngayBHXH,
          thangsinh: thangSinh,
          thang: thang,
          nam: nam,
          loaihd: Number(hd.loaihopdong) || 0,
          songuoiphuthuoc: soNPT,
          giamtrubanthan: me.GIAM_TRU_BAN_THAN,
          giamtrunpt: me.GIAM_TRU_NPT,
        };
        Object.keys(me.BIEN_KPI).forEach(function (t) {
          V[t] = k[me.BIEN_KPI[t]];
        });
        var khoi = function (key) {
          var bt = muc[key];
          if (!me.oCo(bt)) return null;
          var r = me.ctCut(bt) ? null : me.tinhKhoi(bt, V);
          if (!r) chuaAD[key] = "công thức lỗi";
          return r;
        };
        var ct = function (key) {
          var r = khoi(key);
          return r ? r.cuoi : 0;
        };
        var ctHai = function (key) {
          var r = khoi(key);
          var tron = function (x) {
            return Math.max(0, Math.round(x));
          };
          if (!r) return { nv: null, cty: null };
          if (r && (!r.gan.nv || !r.gan.cty))
            chuaAD[key] = "thiếu kết quả nv hoặc cty";
          return r && r.gan.nv && r.gan.cty
            ? { nv: tron(r.S.nv), cty: tron(r.S.cty) }
            : { nv: 0, cty: 0 };
        };

        // Hỗ trợ lương: số ngày phép có lương (ô trống = không tính)
        var coHT = me.oCo(muc.hotroluong),
          soPhep = me.soNgayPhep(muc);
        // KL vẫn được ghi nhận đủ trong ngày phép, nhưng mỗi tháng chỉ hưởng lương tối đa một ngày.
        var ngayHT = !coHT
          ? 0
          : Math.max(
              0,
              soPhep != null
                ? Math.min(ngayPhep, soPhep, 1)
                : Math.min(ct("hotroluong"), 1),
            );
        V.luongngay = partTime ? lcb : lcb / CC;
        V.parttime = partTime ? 1 : 0;
        V.ngaylelam = congLeLam;
        V.congleheso = congLeHeSo;
        V.songayle = Object.keys(dsLe).length;
        V.songaynghile = ngayLe;
        V.songaylamle = congLeLam;
        var heSoMax =
          Object.keys(dsLe).reduce(function (m, k) {
            return Math.max(m, dsLe[k]);
          }, 0) || me.HE_SO_LE;
        V.hesole = congLeLam > 0 ? congLeHeSo / congLeLam : heSoMax; // nhiều ngày lễ khác hệ số thì lấy bình quân
        V.tienlelam = Math.round(V.luongngay * heSoLeLam);
        // Lương cơ bản: ngày đi làm lễ đã trả ở Lễ tết; tổng ngày được trả không quá công chuẩn
        var ncThuong = Math.max(0, nc - congLeLam);
        them(
          "luongcoban",
          "Lương cơ bản",
          partTime
            ? lcb * ncThuong
            : (lcb / CC) *
                Math.min(
                  ncThuong,
                  Math.max(0, CC - ngayHT - ngayLe - congLeLam),
                ),
        );

        var loai = {},
          dienThoai = 0,
          anCa = 0,
          congTac = 0,
          tongPC = 0,
          pcKhongThue = 0,
          pcCoThue = 0,
          pcBHXH = 0;
        r2[1].forEach(function (l) {
          loai[l.maloaiphucap] = l;
        });
        // Cột Đóng thuế / Đóng BHXH của loại phụ cấp: không tích Đóng thuế thì không tính thuế, tích Đóng BHXH thì cộng vào mức đóng
        var cot = Object.keys(r2[1][0] || {});
        var cotThue = cot.filter(function (c) {
          return /thue|tncn/i.test(c);
        })[0];
        var cotBH = cot.filter(function (c) {
          return /bhxh|baohiem|bh$|^bh/i.test(c) && !/maloai/i.test(c);
        })[0];
        r2[0].forEach(function (p) {
          // Phụ cấp theo mức lương: có công thức thì tính theo công thức (sotien = số tiền), không thì theo ngày công / số tiền
          var ma2 = String(p.maloaiphucap || ""),
            l = loai[ma2] || {},
            tien = n(p.sotien),
            ten = l.tenphucap || ma2,
            v;
          if (me.oCo(p.congthuc)) {
            v = me.tinhCT(p.congthuc, Object.assign({}, V, { sotien: tien }));
            if (v === null) {
              chuaAD["pc_" + ma2] = "công thức lỗi";
              v = 0;
            }
          } else if (partTime) v = tien * nc;
          else if (bit(l.tinhtheongay)) v = (tien / CC) * ncTinh;
          else v = tien;
          v = Math.round(v);
          them("pc_" + ma2, ten, v);
          V["pc_" + ma2.toLowerCase().replace(/\W+/g, "_")] = gt["pc_" + ma2]; // biến pc_<mã> dùng trong công thức
          tongPC += v;
          if (me.DIEN_THOAI.test(ma2 + " " + ten)) dienThoai += v;
          else if (me.AN_CA.test(ma2 + " " + ten)) anCa += v;
          else if (me.CONG_TAC.test(ma2 + " " + ten)) congTac += v;
          var coThue = cotThue
            ? bit(l[cotThue])
            : !(
                me.DIEN_THOAI.test(ma2 + " " + ten) ||
                me.AN_CA.test(ma2 + " " + ten) ||
                me.CONG_TAC.test(ma2 + " " + ten)
              );
          if (coThue) pcCoThue += v;
          else pcKhongThue += v;
          if (cotBH && bit(l[cotBH])) pcBHXH += Math.round(tien);
        });
        V.dienthoai = dienThoai;
        V.anca = anCa;
        V.congtacphi = congTac;
        V.phucap = tongPC;
        V.pckhongthue = pcKhongThue;
        V.pccothue = pcCoThue;
        V.pcbhxh = pcBHXH;

        // Các biến hợp đồng/phụ lục này là một phần môi trường công thức
        // của phiếu lương, đặc biệt với công thức TNCN lũy tiến.
        var plSaiNgay = function (p) {
          var tu = ngay(p.tungay),
            den = ngay(p.denngay);
          return !!(tu && den && den < tu);
        };
        var plKhongBH = (r2[5] || []).filter(function (p) {
          var tu = ngay(p.tungay),
            den = ngay(p.denngay);
          return (
            bit(p.bhxh) &&
            !plSaiNgay(p) &&
            (!tu || tu <= cuoi) &&
            (!den || den >= dau)
          );
        });
        var plDongCD = plKhongBH.filter(function (p) {
          return bit(p.congdoan);
        });
        var homNay = new Date(),
          hdKTTrong = !ngay(hd.ngayketthuc);
        var hdBD = ngay(hd.ngaybatdau),
          soThangHD = 0;
        var hdKT = hdKTTrong
          ? homNay.getFullYear() +
            "-" +
            pad(homNay.getMonth() + 1) +
            "-" +
            pad(homNay.getDate())
          : ngay(hd.ngayketthuc);
        if (hdBD && hdKT && hdKT >= hdBD) {
          var sauKT = me.congThang ? me.congThang(hdKT, 0, 1) : hdKT;
          if (me.congThang) {
            var thg = 0;
            while (thg < 1200 && me.congThang(hdBD, thg + 1) <= sauKT) thg++;
            var moc = me.congThang(hdBD, thg);
            var soNgay = function (a, b) {
              return Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
            };
            soThangHD =
              thg +
              Math.floor(
                (soNgay(moc, sauKT) /
                  soNgay(moc, me.congThang(hdBD, thg + 1))) *
                  100,
              ) /
                100;
          } else {
            soThangHD = Math.max(
              0,
              (Date.parse(hdKT) - Date.parse(hdBD)) / 864e5 / 30 + 1,
            );
          }
        }
        V.khongbhxh = plKhongBH.length ? 1 : 0;
        V.khongcongdoan = plKhongBH.length && !plDongCD.length ? 1 : 0;
        V.dongcongdoan = plDongCD.length ? 1 : 0;
        V.sothanghd = soThangHD;
        V.hdngan = 0;

        var kpi = me.oCo(muc.kpi)
          ? me.tinhKPI(muc.kpi, V)
          : { gt: {}, loi: [] };
        kpi.loi.forEach(function (x) {
          chuaAD[x] = "công thức lỗi hoặc trùng";
        });
        var dsKPI = Object.keys(kpi.gt).concat(kpi.loi),
          soKPI = dsKPI.length
            ? Math.max.apply(
                null,
                dsKPI.map(function (x) {
                  return Number(x.slice(3));
                }),
              )
            : 0;
        V.kpi = 0;
        for (var i = 1; i <= soKPI; i++) {
          them("kpi" + i, "KPI " + i, kpi.gt["kpi" + i] || 0);
          V.kpi += kpi.gt["kpi" + i] || 0;
        }

        if (coHT)
          them(
            "hotroluong",
            "Hỗ trợ lương" + (ngayHT ? " (" + ngayHT + " ngày phép)" : ""),
            V.luongngay * ngayHT,
          );
        V.hotroluong = gt.hotroluong || 0;
        var tru = {},
          cty = {},
          h = V.khongbhxh ? { nv: 0, cty: 0 } : ctHai("bhxh");
        tru.bhxh = h.nv;
        cty.bhxh = h.cty;
        V.bhxh = h.nv;
        V.bhxhcty = h.cty;
        if (me.oCo(muc.letet)) {
          them(
            "letet",
            "Ngày lễ" + (V.songayle ? " (" + V.songayle + " ngày)" : ""),
            Math.max(0, ct("letet")),
          );
          V.letet = gt.letet;
        }
        if (me.oCo(muc.sinhnhat)) {
          them("sinhnhat", "Sinh nhật", Math.max(0, ct("sinhnhat")));
          V.sinhnhat = gt.sinhnhat;
        }
        V.tongthu = thu.reduce(function (s, x) {
          return s + gt[x[0]];
        }, 0);
        if (V.khongcongdoan) h = { nv: 0, cty: 0 };
        else if (V.khongbhxh && V.dongcongdoan) {
          var giuBH = V.bhxh,
            bh0 = ctHai("bhxh");
          V.bhxh = bh0.nv;
          h = ctHai("congdoan");
          V.bhxh = giuBH;
        } else h = ctHai("congdoan");
        tru.congdoan = h.nv;
        cty.congdoan = h.cty;
        V.congdoan = h.nv;
        V.congdoancty = h.cty;
        // Thuế là ba ô độc lập trong mucluong. Tính theo thứ tự để một ô
        // có thể dùng kết quả ô trước mà không bắt buộc đủ cả bộ.
        var thueValue = {},
          taxFormulaConfigured = me.oCo(muc.thuetncn);
        ["chiuthue", "tntt", "thuetncn"].forEach(function (field) {
          // An empty thuetncn cell is an intentional non-applicable
          // formula, not a formula evaluation failure.
          if (field === "thuetncn" && !taxFormulaConfigured) return;
          var result = khoi(field);
          if (!result) return;
          var value = Object.prototype.hasOwnProperty.call(result.S, field)
            ? result.S[field]
            : result.cuoi;
          V[field] = Number(value) || 0;
          thueValue[field] = Math.round(V[field]);
        });
        if (thueValue.tntt == null) V.tntt = null;
        tru.thuetncn =
          thueValue.thuetncn == null ? null : Math.max(0, thueValue.thuetncn);

        return {
          thu: thu,
          gt: gt,
          tru: tru,
          cty: cty,
          k: k,
          chuaAD: chuaAD,
          taxFormulaConfigured: taxFormulaConfigured,
          thieuKet: thieuKet,
          vitri: vt.tenvitrilv || vitri,
          canh: canh,
          inputs: {
            congThuong: ncThuong,
            congTong: nc,
            nghiPhepHuongLuong: ngayHT,
            nghiLe: ngayLe,
            lamLe: congLeLam,
            soNPT: soNPT,
            thuNhapChiuThue:
              thueValue.chiuthue == null ? null : thueValue.chiuthue,
            thuNhapTinhThue: V.tntt,
            giamTruBanThan: V.giamtrubanthan,
            giamTruNPT: soNPT * V.giamtrunpt,
            thangSinh: thangSinh,
            thamNien: thamNien,
            batDau: batDau,
          },
          phucap: {
            dienThoai: dienThoai,
            anCa: anCa,
            congTac: congTac,
            tong: tongPC,
          },
        };
      },
    };
    return engine;
  },
};
