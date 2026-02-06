"use strict";

const state = {
  rules: [],
  batches: [],
  orders: [],
  filters: {
    courier: "all",
    exceptionType: "all",
    diffMin: "",
    diffMax: "",
    onlyPending: true,
  },
  selectedOrderIds: new Set(),
  ui: {
    activePage: "batches",
    selectedRuleId: null,
    selectedBatchId: null,
  },
};

const dom = {};

const conclusionOptions = [
  "已确认",
  "需补收",
  "需退款",
  "退回核查",
  "待处理",
];

const exceptionTypes = ["费用偏高", "费用偏低", "未匹配规则"];

function cacheDom() {
  dom.navButtons = document.querySelectorAll(".nav-btn");
  dom.pages = document.querySelectorAll(".page");
  dom.currentMonth = document.getElementById("current-month");

  dom.batchNameInput = document.getElementById("batch-name-input");
  dom.batchCourierSelect = document.getElementById("batch-courier-select");
  dom.newBatchBtn = document.getElementById("btn-new-batch");
  dom.importCourierSelect = document.getElementById("import-courier-select");
  dom.fileImport = document.getElementById("file-import");
  dom.archiveBatchSelect = document.getElementById("archive-batch-select");
  dom.archiveSelectedBtn = document.getElementById("btn-archive-selected");
  dom.batchCards = document.getElementById("batch-cards");
  dom.batchStats = document.getElementById("batch-stats");

  dom.filterCourier = document.getElementById("filter-courier");
  dom.filterException = document.getElementById("filter-exception");
  dom.filterMin = document.getElementById("filter-min");
  dom.filterMax = document.getElementById("filter-max");
  dom.filterPending = document.getElementById("filter-pending");
  dom.exportBtn = document.getElementById("btn-export");
  dom.bulkSelectAll = document.getElementById("bulk-select-all");
  dom.bulkConclusion = document.getElementById("bulk-conclusion");
  dom.bulkRemark = document.getElementById("bulk-remark");
  dom.bulkApplyBtn = document.getElementById("btn-bulk-apply");
  dom.exceptionsTable = document.getElementById("exceptions-table");
  dom.exceptionsEmpty = document.getElementById("exceptions-empty");

  dom.ruleSearch = document.getElementById("rule-search");
  dom.ruleActiveOnly = document.getElementById("rule-active-only");
  dom.ruleCopyBtn = document.getElementById("btn-rule-copy");
  dom.ruleItems = document.getElementById("rule-items");
  dom.ruleForm = document.getElementById("rule-form");
  dom.ruleActive = document.getElementById("rule-active");
  dom.ruleCourier = document.getElementById("rule-courier");
  dom.ruleBaseWeight = document.getElementById("rule-base-weight");
  dom.ruleBasePrice = document.getElementById("rule-base-price");
  dom.ruleAddWeight = document.getElementById("rule-add-weight");
  dom.ruleAddPrice = document.getElementById("rule-add-price");
  dom.ruleBoxFee = document.getElementById("rule-box-fee");
  dom.ruleBagFee = document.getElementById("rule-bag-fee");
  dom.ruleOtherFee = document.getElementById("rule-other-fee");
  dom.ruleTolerance = document.getElementById("rule-tolerance");
  dom.ruleToleranceValue = document.getElementById("rule-tolerance-value");

  dom.toast = document.getElementById("toast");
}

function bindEvents() {
  dom.navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setPage(btn.dataset.page);
    });
  });

  window.addEventListener("hashchange", syncPageFromHash);

  dom.newBatchBtn.addEventListener("click", handleNewBatch);
  dom.fileImport.addEventListener("change", handleFileImport);
  dom.archiveBatchSelect.addEventListener("change", handleArchiveSelection);
  dom.archiveSelectedBtn.addEventListener("click", handleArchiveSelected);
  dom.batchCards.addEventListener("click", handleBatchCardActions);

  [dom.filterCourier, dom.filterException, dom.filterMin, dom.filterMax].forEach(
    (item) => item.addEventListener("input", handleFilterChange),
  );
  dom.filterPending.addEventListener("change", handleFilterChange);
  dom.exportBtn.addEventListener("click", exportCurrentView);

  dom.bulkSelectAll.addEventListener("change", handleSelectAll);
  dom.bulkApplyBtn.addEventListener("click", handleBulkApply);

  dom.exceptionsTable.addEventListener("change", handleTableChange);
  dom.exceptionsTable.addEventListener("click", handleTableClick);

  dom.ruleSearch.addEventListener("input", renderRulesList);
  dom.ruleActiveOnly.addEventListener("change", renderRulesList);
  dom.ruleCopyBtn.addEventListener("click", handleRuleCopy);
  dom.ruleItems.addEventListener("click", handleRuleSelection);
  dom.ruleItems.addEventListener("change", handleRuleToggle);
  dom.ruleTolerance.addEventListener("input", () => {
    dom.ruleToleranceValue.textContent = Number(
      dom.ruleTolerance.value,
    ).toFixed(1);
  });
  dom.ruleForm.addEventListener("submit", handleRuleSave);
}

function init() {
  cacheDom();
  bindEvents();
  seedData();
  syncPageFromHash();
  renderAll();
}

function seedData() {
  state.rules = [
    {
      id: createId("rule"),
      courier: "顺丰",
      active: true,
      baseWeight: 1,
      basePrice: 12,
      addWeight: 1,
      addPrice: 2,
      boxFee: 1.8,
      bagFee: 1.2,
      otherFee: 0.6,
      tolerance: 1,
    },
    {
      id: createId("rule"),
      courier: "中通",
      active: true,
      baseWeight: 1,
      basePrice: 8,
      addWeight: 1,
      addPrice: 1.5,
      boxFee: 1.2,
      bagFee: 0.8,
      otherFee: 0.5,
      tolerance: 0.8,
    },
    {
      id: createId("rule"),
      courier: "圆通",
      active: false,
      baseWeight: 1,
      basePrice: 9,
      addWeight: 1,
      addPrice: 1.8,
      boxFee: 1.1,
      bagFee: 0.7,
      otherFee: 0.4,
      tolerance: 0.6,
    },
  ];

  const batch1 = createBatch("2026-02 顺丰账单", "顺丰", "import");
  const batch2 = createBatch("2026-02 中通账单", "中通", "import");
  state.batches.push(batch1, batch2);

  const sampleOrders = [
    createOrder({
      batchId: batch1.id,
      courier: "顺丰",
      waybillNo: "SF20260201001",
      orderNo: "SO-9012",
      weight: 1.2,
      packaging: "纸箱",
      billFee: 15.5,
    }),
    createOrder({
      batchId: batch1.id,
      courier: "顺丰",
      waybillNo: "SF20260201002",
      orderNo: "SO-9013",
      weight: 0.8,
      packaging: "纸袋",
      billFee: 12.1,
    }),
    createOrder({
      batchId: batch1.id,
      courier: "顺丰",
      waybillNo: "SF20260201003",
      orderNo: "SO-9014",
      weight: 3.4,
      packaging: "纸箱",
      billFee: 19.8,
    }),
    createOrder({
      batchId: batch2.id,
      courier: "中通",
      waybillNo: "ZT20260202001",
      orderNo: "SO-9051",
      weight: 2.5,
      packaging: "纸袋",
      billFee: 14.2,
    }),
    createOrder({
      batchId: batch2.id,
      courier: "中通",
      waybillNo: "ZT20260202002",
      orderNo: "SO-9052",
      weight: 1.1,
      packaging: "纸箱",
      billFee: 9.3,
    }),
    createOrder({
      batchId: batch2.id,
      courier: "中通",
      waybillNo: "ZT20260202003",
      orderNo: "SO-9053",
      weight: 0.6,
      packaging: "无",
      billFee: 6.8,
    }),
  ];

  state.orders.push(...sampleOrders);
  recalculateAllBatches();

  state.ui.selectedBatchId = batch1.id;
  state.ui.selectedRuleId = state.rules[0].id;
}

function setPage(pageId) {
  state.ui.activePage = pageId;
  dom.pages.forEach((page) => {
    page.classList.toggle("is-active", page.id === `page-${pageId}`);
  });
  dom.navButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.page === pageId);
  });
  if (location.hash !== `#${pageId}`) {
    history.replaceState(null, "", `#${pageId}`);
  }
}

function syncPageFromHash() {
  const pageId = location.hash.replace("#", "");
  if (pageId) {
    setPage(pageId);
  } else {
    setPage(state.ui.activePage);
  }
}

function handleNewBatch() {
  const name = dom.batchNameInput.value.trim();
  const courier = dom.batchCourierSelect.value;
  if (!courier) {
    showToast("请选择快递公司", "warning");
    return;
  }
  const batchName = name || `${getCurrentMonth()} ${courier}账单`;
  const batch = createBatch(batchName, courier, "manual");
  state.batches.push(batch);
  state.ui.selectedBatchId = batch.id;
  dom.batchNameInput.value = "";
  recalculateBatch(batch.id);
  renderBatchPage();
  renderExceptions();
  showToast("已创建对账批次", "success");
}

async function handleFileImport(event) {
  const file = event.target.files[0];
  if (!file) return;
  if (!window.XLSX) {
    showToast("缺少 Excel 解析库，请检查网络", "warning");
    return;
  }
  const courierOverride = dom.importCourierSelect.value;
  try {
    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data, { type: "array" });
    const [sheetName] = workbook.SheetNames;
    if (!sheetName) {
      showToast("未找到可用 Sheet", "warning");
      return;
    }
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, {
      defval: "",
      raw: false,
    });
    if (!rows.length) {
      showToast("账单为空", "warning");
      return;
    }
    const batchName = file.name.replace(/\.[^/.]+$/, "");
    const courier = courierOverride || detectCourier(rows) || "未识别";
    const batch = createBatch(batchName, courier, "import");
    state.batches.push(batch);

    const orders = rows.map((row, index) =>
      mapRowToOrder(row, index, batch, courierOverride),
    );
    state.orders.push(...orders);
    recalculateBatch(batch.id);
    state.ui.selectedBatchId = batch.id;
    renderAll();
    showToast(`已导入 ${orders.length} 条账单`, "success");
  } catch (error) {
    console.error(error);
    showToast("导入失败，请检查 Excel 格式", "warning");
  } finally {
    dom.fileImport.value = "";
  }
}

function handleArchiveSelection() {
  state.ui.selectedBatchId = dom.archiveBatchSelect.value;
  updateArchiveButtonState();
}

function handleArchiveSelected() {
  const batch = getBatch(state.ui.selectedBatchId);
  if (!batch) return;
  if (batch.pendingCount > 0) {
    showToast("待处理异常数为 0 时才能归档", "warning");
    return;
  }
  batch.status = "archived";
  renderBatchPage();
  renderExceptions();
  showToast("批次已归档，订单已锁定", "success");
}

function handleBatchCardActions(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const batchId = button.dataset.batchId;
  if (button.dataset.action === "archive") {
    state.ui.selectedBatchId = batchId;
    handleArchiveSelected();
  }
}

function handleFilterChange() {
  state.filters.courier = dom.filterCourier.value;
  state.filters.exceptionType = dom.filterException.value;
  state.filters.diffMin = dom.filterMin.value;
  state.filters.diffMax = dom.filterMax.value;
  state.filters.onlyPending = dom.filterPending.checked;
  renderExceptions();
}

function handleSelectAll() {
  const visibleOrderIds = getFilteredOrders()
    .filter((order) => !isOrderLocked(order))
    .map((order) => order.id);
  if (dom.bulkSelectAll.checked) {
    visibleOrderIds.forEach((id) => state.selectedOrderIds.add(id));
  } else {
    visibleOrderIds.forEach((id) => state.selectedOrderIds.delete(id));
  }
  renderExceptions();
}

function handleBulkApply() {
  const conclusion = dom.bulkConclusion.value;
  const remark = dom.bulkRemark.value.trim();
  if (!conclusion && !remark) {
    showToast("请填写批量处理内容", "warning");
    return;
  }
  const updatedIds = [];
  state.selectedOrderIds.forEach((id) => {
    const order = state.orders.find((item) => item.id === id);
    if (!order || isOrderLocked(order)) return;
    if (conclusion) {
      order.conclusion = conclusion;
      order.status = conclusion === "待处理" ? "pending" : "resolved";
    }
    if (remark) {
      order.remark = remark;
    }
    updatedIds.push(order.id);
  });
  if (!updatedIds.length) {
    showToast("未选择可修改的订单", "warning");
    return;
  }
  recalculateAllBatches();
  renderExceptions();
  renderBatchPage();
  showToast(`已批量更新 ${updatedIds.length} 条订单`, "success");
}

function handleTableChange(event) {
  const target = event.target;
  const row = target.closest("tr[data-order-id]");
  if (!row) return;
  const orderId = row.dataset.orderId;
  const order = state.orders.find((item) => item.id === orderId);
  if (!order) return;

  if (target.matches('input[type="checkbox"][data-select]')) {
    if (target.checked) {
      state.selectedOrderIds.add(orderId);
    } else {
      state.selectedOrderIds.delete(orderId);
    }
    updateSelectAllState();
    return;
  }

  if (isOrderLocked(order)) {
    return;
  }

  if (target.matches("select[data-field='conclusion']")) {
    order.conclusion = target.value;
    order.status = target.value === "待处理" ? "pending" : "resolved";
  }
  if (target.matches("input[data-field='remark']")) {
    order.remark = target.value;
  }
  recalculateAllBatches();
  renderExceptions();
  renderBatchPage();
}

function handleTableClick(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const row = button.closest("tr[data-order-id]");
  if (!row) return;
  const orderId = row.dataset.orderId;
  const order = state.orders.find((item) => item.id === orderId);
  if (!order) return;
  if (isOrderLocked(order)) {
    showToast("该订单已锁定", "warning");
    return;
  }
  if (button.dataset.action === "save") {
    showToast("对账结论已保存", "success");
    recalculateAllBatches();
    renderBatchPage();
  }
}

function handleRuleSelection(event) {
  const item = event.target.closest("li[data-rule-id]");
  if (!item) return;
  state.ui.selectedRuleId = item.dataset.ruleId;
  renderRulesList();
  renderRuleForm();
}

function handleRuleToggle(event) {
  const toggle = event.target.closest("input[data-action='toggle-rule']");
  if (!toggle) return;
  const ruleId = toggle.dataset.ruleId;
  const rule = state.rules.find((item) => item.id === ruleId);
  if (!rule) return;
  rule.active = toggle.checked;
  renderRulesList();
  renderExceptions();
  renderBatchPage();
}

function handleRuleCopy() {
  const rule = getSelectedRule();
  if (!rule) {
    showToast("请选择要复制的规则", "warning");
    return;
  }
  const copy = {
    ...rule,
    id: createId("rule"),
    courier: `${rule.courier}-复制`,
    active: false,
  };
  state.rules.push(copy);
  state.ui.selectedRuleId = copy.id;
  renderRulesList();
  renderRuleForm();
  showToast("已复制计费规则", "success");
}

function handleRuleSave(event) {
  event.preventDefault();
  const rule = getSelectedRule();
  if (!rule) return;
  const courier = dom.ruleCourier.value.trim();
  if (!courier) {
    showToast("快递公司不能为空", "warning");
    return;
  }
  rule.courier = courier;
  rule.active = dom.ruleActive.checked;
  rule.baseWeight = parseNumber(dom.ruleBaseWeight.value);
  rule.basePrice = parseNumber(dom.ruleBasePrice.value);
  rule.addWeight = parseNumber(dom.ruleAddWeight.value);
  rule.addPrice = parseNumber(dom.ruleAddPrice.value);
  rule.boxFee = parseNumber(dom.ruleBoxFee.value);
  rule.bagFee = parseNumber(dom.ruleBagFee.value);
  rule.otherFee = parseNumber(dom.ruleOtherFee.value);
  rule.tolerance = parseNumber(dom.ruleTolerance.value);

  recalculateAllOrders();
  recalculateAllBatches();
  renderAll();
  showToast("计费规则已保存", "success");
}

function renderAll() {
  renderBatchPage();
  renderExceptions();
  renderRulesList();
  renderRuleForm();
  updateSelectAllState();
  dom.currentMonth.textContent = getCurrentMonth();
}

function renderBatchPage() {
  renderBatchCards();
  renderBatchStats();
  renderBatchControls();
}

function renderBatchCards() {
  dom.batchCards.innerHTML = "";
  if (!state.batches.length) {
    dom.batchCards.innerHTML =
      '<div class="table-empty is-visible">暂无批次</div>';
    return;
  }
  const fragments = document.createDocumentFragment();
  state.batches.forEach((batch) => {
    const card = document.createElement("div");
    card.className = `batch-card ${
      batch.status === "archived" ? "archived" : ""
    }`;
    const diffClass = getDiffClass(batch.diffTotal);
    const canArchive = batch.pendingCount === 0 && batch.status !== "archived";
    card.innerHTML = `
      <div class="card-title">${escapeHtml(batch.name)}</div>
      <div class="card-subtitle">快递公司：${escapeHtml(
        batch.courier,
      )}</div>
      <div class="card-row">
        <span>快递方总费用</span>
        <strong>${formatCurrency(batch.billTotal)}</strong>
      </div>
      <div class="card-row">
        <span>系统计算总费用</span>
        <strong>${formatCurrency(batch.systemTotal)}</strong>
      </div>
      <div class="card-row">
        <span>总差额</span>
        <strong class="diff ${diffClass}">
          ${formatDiff(batch.diffTotal)}
        </strong>
      </div>
      <div class="card-footer">
        <span class="tag ${getStatusTagClass(batch.status)}">${getStatusLabel(
      batch.status,
    )}</span>
        <span class="tag danger">异常 ${batch.exceptionCount}</span>
        <button
          class="btn ghost"
          data-action="archive"
          data-batch-id="${batch.id}"
          ${canArchive ? "" : "disabled"}
        >
          归档
        </button>
      </div>
    `;
    fragments.appendChild(card);
  });
  dom.batchCards.appendChild(fragments);
}

function renderBatchStats() {
  const totals = state.orders.reduce(
    (acc, order) => {
      if (!order.isException) return acc;
      acc.exceptionCount += 1;
      if (order.status === "pending") acc.pendingCount += 1;
      acc.diffTotal += order.diff;
      return acc;
    },
    { diffTotal: 0, exceptionCount: 0, pendingCount: 0 },
  );

  dom.batchStats.innerHTML = `
    <div class="stat-item">
      <div class="label">当月总差额</div>
      <div class="value diff ${getDiffClass(totals.diffTotal)}">
        ${formatDiff(totals.diffTotal)}
      </div>
    </div>
    <div class="stat-item">
      <div class="label">总异常订单数</div>
      <div class="value">${totals.exceptionCount}</div>
    </div>
    <div class="stat-item">
      <div class="label">待处理数</div>
      <div class="value">${totals.pendingCount}</div>
    </div>
  `;
}

function renderBatchControls() {
  const courierOptions = getCourierOptions();
  dom.batchCourierSelect.innerHTML = courierOptions;
  dom.importCourierSelect.innerHTML =
    '<option value="">从账单识别快递公司</option>' + courierOptions;
  dom.archiveBatchSelect.innerHTML = state.batches
    .map(
      (batch) =>
        `<option value="${batch.id}">${escapeHtml(batch.name)}</option>`,
    )
    .join("");
  if (!state.ui.selectedBatchId && state.batches[0]) {
    state.ui.selectedBatchId = state.batches[0].id;
  }
  if (state.ui.selectedBatchId) {
    dom.archiveBatchSelect.value = state.ui.selectedBatchId;
  }
  updateArchiveButtonState();
}

function updateArchiveButtonState() {
  const batch = getBatch(state.ui.selectedBatchId);
  if (!batch) {
    dom.archiveSelectedBtn.disabled = true;
    return;
  }
  dom.archiveSelectedBtn.disabled =
    batch.pendingCount > 0 || batch.status === "archived";
}

function renderExceptions() {
  renderExceptionFilters();
  renderExceptionsTable();
  updateSelectAllState();
}

function renderExceptionFilters() {
  const couriers = ["all", ...new Set(state.orders.map((o) => o.courier))];
  dom.filterCourier.innerHTML = couriers
    .map((courier) => {
      const label = courier === "all" ? "全部快递公司" : courier;
      return `<option value="${courier}">${escapeHtml(label)}</option>`;
    })
    .join("");
  dom.filterCourier.value = state.filters.courier;

  dom.filterException.innerHTML = ["all", ...exceptionTypes]
    .map((type) => {
      const label = type === "all" ? "全部异常类型" : type;
      return `<option value="${type}">${escapeHtml(label)}</option>`;
    })
    .join("");
  dom.filterException.value = state.filters.exceptionType;
}

function renderExceptionsTable() {
  const rows = getFilteredOrders();
  const tbody = dom.exceptionsTable.querySelector("tbody");
  tbody.innerHTML = "";
  if (!rows.length) {
    dom.exceptionsEmpty.classList.add("is-visible");
  } else {
    dom.exceptionsEmpty.classList.remove("is-visible");
  }
  rows.forEach((order) => {
    const batch = getBatch(order.batchId);
    const locked = isOrderLocked(order);
    const diffClass = getDiffClass(order.diff);
    const row = document.createElement("tr");
    row.dataset.orderId = order.id;
    row.className = `${order.status === "pending" ? "row--pending" : ""} ${
      locked ? "archived" : ""
    }`;
    row.innerHTML = `
      <td>
        <input
          type="checkbox"
          data-select
          ${state.selectedOrderIds.has(order.id) ? "checked" : ""}
          ${locked ? "disabled" : ""}
        />
      </td>
      <td>${batch ? escapeHtml(batch.name) : "-"}</td>
      <td>${escapeHtml(order.waybillNo)}</td>
      <td>${escapeHtml(order.courier)}</td>
      <td>${formatCurrency(order.billFee)}</td>
      <td>${formatCurrency(order.systemFee)}</td>
      <td class="diff ${diffClass}">${formatDiff(order.diff)}</td>
      <td>${escapeHtml(order.exceptionType)}</td>
      <td>
        <select data-field="conclusion" ${
          locked ? "disabled" : ""
        } class="select">
          ${renderConclusionOptions(order.conclusion)}
        </select>
      </td>
      <td>
        <input
          data-field="remark"
          class="input"
          type="text"
          value="${escapeHtml(order.remark)}"
          ${locked ? "disabled" : ""}
        />
      </td>
      <td>
        <span class="tag ${getStatusTagClass(order.status)}">
          ${getStatusLabel(order.status)}
        </span>
      </td>
      <td>
        <button
          class="btn ghost"
          data-action="save"
          ${locked ? "disabled" : ""}
        >
          保存
        </button>
      </td>
    `;
    tbody.appendChild(row);
  });
}

function renderRulesList() {
  const search = dom.ruleSearch.value.trim();
  const activeOnly = dom.ruleActiveOnly.checked;
  const rules = state.rules.filter((rule) => {
    if (activeOnly && !rule.active) return false;
    if (!search) return true;
    return rule.courier.includes(search);
  });

  dom.ruleItems.innerHTML = "";
  rules.forEach((rule) => {
    const item = document.createElement("li");
    item.className = `rule-item ${
      rule.id === state.ui.selectedRuleId ? "is-selected" : ""
    }`;
    item.dataset.ruleId = rule.id;
    item.innerHTML = `
      <div class="rule-item-header">
        <div>${escapeHtml(rule.courier)}</div>
        <label class="checkbox">
          <input
            type="checkbox"
            data-action="toggle-rule"
            data-rule-id="${rule.id}"
            ${rule.active ? "checked" : ""}
          />
          启用
        </label>
      </div>
      <div class="rule-item-meta">
        首重 ${rule.baseWeight}kg / ¥${rule.basePrice}，续重 ¥${rule.addPrice}
      </div>
    `;
    dom.ruleItems.appendChild(item);
  });
}

function renderRuleForm() {
  const rule = getSelectedRule();
  if (!rule) {
    dom.ruleForm.reset();
    dom.ruleToleranceValue.textContent = "0.0";
    return;
  }
  dom.ruleActive.checked = rule.active;
  dom.ruleCourier.value = rule.courier;
  dom.ruleBaseWeight.value = rule.baseWeight;
  dom.ruleBasePrice.value = rule.basePrice;
  dom.ruleAddWeight.value = rule.addWeight;
  dom.ruleAddPrice.value = rule.addPrice;
  dom.ruleBoxFee.value = rule.boxFee;
  dom.ruleBagFee.value = rule.bagFee;
  dom.ruleOtherFee.value = rule.otherFee;
  dom.ruleTolerance.value = rule.tolerance;
  dom.ruleToleranceValue.textContent = Number(rule.tolerance).toFixed(1);
}

function getFilteredOrders() {
  const { courier, exceptionType, diffMin, diffMax, onlyPending } =
    state.filters;
  const min = parseNumber(diffMin);
  const max = parseNumber(diffMax);
  return state.orders
    .filter((order) => order.isException)
    .filter((order) => (onlyPending ? order.status === "pending" : true))
    .filter((order) => (courier === "all" ? true : order.courier === courier))
    .filter((order) =>
      exceptionType === "all" ? true : order.exceptionType === exceptionType,
    )
    .filter((order) => {
      const diffAbs = Math.abs(order.diff);
      if (!Number.isNaN(min) && diffAbs < min) return false;
      if (!Number.isNaN(max) && diffAbs > max) return false;
      return true;
    })
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
}

function exportCurrentView() {
  const rows = getFilteredOrders();
  if (!rows.length) {
    showToast("当前视图无数据可导出", "warning");
    return;
  }
  const exportRows = rows.map((order) => ({
    批次: getBatch(order.batchId)?.name || "",
    运单号: order.waybillNo,
    快递公司: order.courier,
    账单费用: order.billFee,
    系统费用: order.systemFee,
    差额: order.diff,
    异常类型: order.exceptionType,
    对账结论: order.conclusion,
    处理备注: order.remark,
    状态: getStatusLabel(order.status),
  }));

  if (window.XLSX) {
    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "异常订单");
    XLSX.writeFile(workbook, "异常订单导出.xlsx");
  } else {
    downloadCsv(exportRows);
  }
  showToast("导出已生成", "success");
}

function downloadCsv(rows) {
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(","),
    ...rows.map((row) =>
      headers.map((key) => `"${String(row[key]).replace(/"/g, '""')}"`).join(","),
    ),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "异常订单导出.csv";
  link.click();
}

function getCourierOptions() {
  const couriers = [...new Set(state.rules.map((rule) => rule.courier))];
  return couriers
    .map(
      (courier) =>
        `<option value="${courier}">${escapeHtml(courier)}</option>`,
    )
    .join("");
}

function createBatch(name, courier, source) {
  return {
    id: createId("batch"),
    name,
    courier,
    source,
    status: "active",
    billTotal: 0,
    systemTotal: 0,
    diffTotal: 0,
    exceptionCount: 0,
    pendingCount: 0,
  };
}

function createOrder({
  batchId,
  courier,
  waybillNo,
  orderNo,
  weight,
  packaging,
  billFee,
}) {
  const rule = getRuleByCourier(courier);
  const systemFee = calculateSystemFee(weight, packaging, rule);
  const diff = roundTo(billFee - systemFee, 2);
  const exceptionType = getExceptionType(diff, rule);
  const isException = exceptionType !== "正常";
  return {
    id: createId("order"),
    batchId,
    courier,
    waybillNo,
    orderNo,
    weight,
    packaging,
    billFee,
    systemFee,
    diff,
    isException,
    exceptionType: isException ? exceptionType : "正常",
    status: isException ? "pending" : "normal",
    conclusion: isException ? "待处理" : "正常",
    remark: "",
  };
}

function recalculateAllOrders() {
  state.orders.forEach((order) => {
    const rule = getRuleByCourier(order.courier);
    const systemFee = calculateSystemFee(order.weight, order.packaging, rule);
    order.systemFee = systemFee;
    order.diff = roundTo(order.billFee - systemFee, 2);
    order.exceptionType = getExceptionType(order.diff, rule);
    order.isException = order.exceptionType !== "正常";
    if (!order.isException) {
      order.status = "normal";
      order.conclusion = "正常";
    } else if (order.status === "normal") {
      order.status = "pending";
      order.conclusion = "待处理";
    }
  });
}

function recalculateAllBatches() {
  state.batches.forEach((batch) => recalculateBatch(batch.id));
}

function recalculateBatch(batchId) {
  const batch = getBatch(batchId);
  if (!batch) return;
  const orders = state.orders.filter((order) => order.batchId === batchId);
  batch.billTotal = roundTo(
    orders.reduce((sum, order) => sum + order.billFee, 0),
    2,
  );
  batch.systemTotal = roundTo(
    orders.reduce((sum, order) => sum + order.systemFee, 0),
    2,
  );
  batch.diffTotal = roundTo(batch.billTotal - batch.systemTotal, 2);
  batch.exceptionCount = orders.filter((order) => order.isException).length;
  batch.pendingCount = orders.filter(
    (order) => order.isException && order.status === "pending",
  ).length;
}

function mapRowToOrder(row, index, batch, courierOverride) {
  const courier =
    courierOverride ||
    pickColumn(row, ["快递公司", "物流公司", "承运商"]) ||
    batch.courier;
  const waybillNo =
    pickColumn(row, ["运单号", "物流单号", "单号", "运单"]) ||
    `${batch.id}-${String(index + 1).padStart(4, "0")}`;
  const orderNo = pickColumn(row, ["订单号", "订单编号", "电商订单"]) || "";
  const weight = parseNumber(
    pickColumn(row, ["计费重量", "重量", "计费重", "重量(kg)", "重量（kg）"]),
  );
  const packaging =
    pickColumn(row, ["包装类型", "包装", "包装材质"]) ||
    inferPackaging(row) ||
    "无";
  const billFee = parseNumber(
    pickColumn(row, ["快递费", "费用", "账单金额", "应付费用", "合计"]),
  );
  return createOrder({
    batchId: batch.id,
    courier,
    waybillNo,
    orderNo,
    weight: Number.isNaN(weight) ? 0 : weight,
    packaging,
    billFee: Number.isNaN(billFee) ? 0 : billFee,
  });
}

function pickColumn(row, keys) {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(row, key) && row[key] !== "") {
      return row[key];
    }
  }
  return "";
}

function inferPackaging(row) {
  const box = parseNumber(pickColumn(row, ["纸箱", "纸盒", "Box"]));
  const bag = parseNumber(pickColumn(row, ["纸袋", "袋", "Bag"]));
  if (!Number.isNaN(box) && box > 0) return "纸箱";
  if (!Number.isNaN(bag) && bag > 0) return "纸袋";
  return "";
}

function detectCourier(rows) {
  const sample = rows.slice(0, 10);
  for (const row of sample) {
    const courier = pickColumn(row, ["快递公司", "物流公司", "承运商"]);
    if (courier) return courier;
  }
  return "";
}

function getRuleByCourier(courier) {
  return state.rules.find(
    (rule) => rule.courier === courier && rule.active,
  );
}

function calculateSystemFee(weight, packaging, rule) {
  if (!rule) return 0;
  const chargeWeight = Math.max(Number(weight) || 0, rule.baseWeight);
  const extraWeight = Math.max(0, chargeWeight - rule.baseWeight);
  const extraUnits = Math.ceil(extraWeight / rule.addWeight);
  const weightFee = rule.basePrice + extraUnits * rule.addPrice;
  const packagingFee = getPackagingFee(packaging, rule);
  return roundTo(weightFee + packagingFee, 2);
}

function getPackagingFee(packaging, rule) {
  const value = String(packaging || "");
  if (value.includes("箱")) return rule.boxFee;
  if (value.includes("袋")) return rule.bagFee;
  if (value.includes("其他")) return rule.otherFee;
  return 0;
}

function getExceptionType(diff, rule) {
  if (!rule) return "未匹配规则";
  if (Math.abs(diff) <= rule.tolerance) return "正常";
  return diff > 0 ? "费用偏高" : "费用偏低";
}

function isOrderLocked(order) {
  const batch = getBatch(order.batchId);
  return batch?.status === "archived";
}

function getBatch(batchId) {
  return state.batches.find((batch) => batch.id === batchId);
}

function getSelectedRule() {
  return state.rules.find((rule) => rule.id === state.ui.selectedRuleId);
}

function getStatusLabel(status) {
  const map = {
    pending: "待处理",
    resolved: "已处理",
    normal: "正常",
    archived: "已归档",
    active: "进行中",
  };
  return map[status] || status;
}

function getStatusTagClass(status) {
  if (status === "pending") return "warning";
  if (status === "resolved") return "success";
  if (status === "archived") return "success";
  return "";
}

function getDiffClass(diff) {
  if (diff > 0) return "positive";
  if (diff < 0) return "negative";
  return "neutral";
}

function renderConclusionOptions(selected) {
  return conclusionOptions
    .map(
      (option) =>
        `<option value="${option}" ${
          option === selected ? "selected" : ""
        }>${option}</option>`,
    )
    .join("");
}

function updateSelectAllState() {
  const visibleOrders = getFilteredOrders().filter(
    (order) => !isOrderLocked(order),
  );
  if (!visibleOrders.length) {
    dom.bulkSelectAll.checked = false;
    return;
  }
  const allSelected = visibleOrders.every((order) =>
    state.selectedOrderIds.has(order.id),
  );
  dom.bulkSelectAll.checked = allSelected;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    minimumFractionDigits: 2,
  }).format(value || 0);
}

function formatDiff(value) {
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${formatCurrency(value)}`;
}

function roundTo(value, digits) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function parseNumber(value) {
  if (typeof value === "number") return value;
  if (value === null || value === undefined) return NaN;
  const cleaned = String(value).replace(/[^\d.-]/g, "");
  const parsed = Number(cleaned);
  return Number.isNaN(parsed) ? NaN : parsed;
}

function createId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now()}`;
}

function getCurrentMonth() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(message) {
  if (!dom.toast) return;
  dom.toast.textContent = message;
  dom.toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    dom.toast.classList.remove("show");
  }, 2400);
}

document.addEventListener("DOMContentLoaded", init);
