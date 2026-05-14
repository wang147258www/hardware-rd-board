const STORAGE_KEY = "hardware-rd-project-board-v2";
const LEGACY_STORAGE_KEY = "hardware-rd-project-board-v1";
const OWNER_STORAGE_KEY = "hardware-rd-project-owners-v1";

const projectTypes = ["ID效果图", "结构设计", "电子硬件", "固件开发", "样机打样", "测试验证", "量产导入"];
const statuses = ["未开始", "进行中", "待确认", "风险", "已完成"];

const columns = [
  { key: "title", label: "标题", type: "text", className: "title-input" },
  { key: "subItem", label: "子项", type: "text", className: "wide" },
  { key: "projectType", label: "项目类型", type: "select", options: projectTypes },
  { key: "rendering", label: "效果图", type: "image" },
  { key: "owner", label: "负责人", type: "owner" },
  { key: "productManager", label: "产品经理", type: "text" },
  { key: "startDate", label: "开始日期", type: "date" },
  { key: "dueDate", label: "截止日期", type: "date" },
  { key: "status", label: "状态", type: "status", options: statuses },
  { key: "remark", label: "备注", type: "textarea", className: "remark-input" },
  { key: "action", label: "操作", type: "action" },
];

let projects = loadProjects();
let owners = loadOwners(projects);
let filters = { search: "", title: "", type: "", status: "" };

const tableHead = document.querySelector("#tableHead");
const projectBody = document.querySelector("#projectBody");
const searchInput = document.querySelector("#searchInput");
const titleFilter = document.querySelector("#titleFilter");
const typeFilter = document.querySelector("#typeFilter");
const statusFilter = document.querySelector("#statusFilter");
const pasteDialog = document.querySelector("#pasteDialog");
const pasteTableInput = document.querySelector("#pasteTableInput");
const pasteModeSelect = document.querySelector("#pasteModeSelect");

const headerAliases = {
  title: ["标题", "分组", "模块", "阶段", "类别", "大类"],
  subItem: ["子项", "项目", "任务", "事项", "工作内容", "名称", "需求"],
  projectType: ["项目类型", "类型", "研发类型", "任务类型"],
  rendering: ["效果图", "图片", "渲染图", "外观图"],
  owner: ["负责人", "责任人", "主责", "owner"],
  productManager: ["产品经理", "产品", "PM", "pm"],
  startDate: ["开始日期", "开始时间", "启动时间", "开始"],
  dueDate: ["截止日期", "截止时间", "完成时间", "计划完成", "交付时间", "截止"],
  status: ["状态", "进度", "当前状态"],
  remark: ["备注", "说明", "风险", "问题", "备注说明"],
};

function defaultProjects() {
  return [
    {
      id: crypto.randomUUID(),
      title: "外观与结构",
      subItem: "整机效果图确认",
      projectType: "ID效果图",
      rendering: "",
      owner: "王工",
      productManager: "赵经理",
      startDate: "2026-05-12",
      dueDate: "2026-05-22",
      status: "进行中",
      remark: "确认正面、侧面、接口区域和配色。",
    },
    {
      id: crypto.randomUUID(),
      title: "电子硬件",
      subItem: "主控板原理图评审",
      projectType: "电子硬件",
      rendering: "",
      owner: "李工",
      productManager: "赵经理",
      startDate: "2026-05-15",
      dueDate: "2026-05-30",
      status: "待确认",
      remark: "重点看电源树、接口保护和关键物料替代。",
    },
    {
      id: crypto.randomUUID(),
      title: "样机验证",
      subItem: "EVT测试计划",
      projectType: "测试验证",
      rendering: "",
      owner: "陈工",
      productManager: "钱经理",
      startDate: "2026-05-20",
      dueDate: "2026-06-08",
      status: "未开始",
      remark: "补齐温升、跌落、老化和产测覆盖项。",
    },
  ];
}

function loadProjects() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed.map(normalizeProject);
    } catch {
      return defaultProjects();
    }
  }

  const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
  if (legacy) {
    try {
      const parsed = JSON.parse(legacy);
      if (Array.isArray(parsed)) return parsed.map(migrateLegacyProject);
    } catch {
      return defaultProjects();
    }
  }

  return defaultProjects();
}

function migrateLegacyProject(item) {
  return normalizeProject({
    id: item.id || crypto.randomUUID(),
    title: item.stage || "硬件研发",
    subItem: item.name || item.code || "研发子项",
    projectType: item.stage === "打样" ? "样机打样" : "电子硬件",
    rendering: "",
    owner: item.owner || "",
    productManager: "",
    startDate: item.startDate || "",
    dueDate: item.mpDate || item.pilotDate || "",
    status: item.status === "阻塞" ? "风险" : item.status || "进行中",
    remark: item.risk || "",
  });
}

function normalizeProject(item) {
  ensureOption(projectTypes, item.projectType);
  ensureOption(statuses, item.status);
  return {
    id: item.id || crypto.randomUUID(),
    title: item.title || "未分组标题",
    subItem: item.subItem || "",
    projectType: projectTypes.includes(item.projectType) ? item.projectType : projectTypes[0],
    rendering: item.rendering || "",
    owner: item.owner || "",
    productManager: item.productManager || "",
    startDate: item.startDate || "",
    dueDate: item.dueDate || "",
    status: statuses.includes(item.status) ? item.status : statuses[0],
    remark: item.remark || "",
  };
}

function ensureOption(options, value) {
  const cleanValue = String(value || "").trim();
  if (cleanValue && !options.includes(cleanValue)) options.push(cleanValue);
}

function loadOwners(items) {
  const saved = localStorage.getItem(OWNER_STORAGE_KEY);
  const base = saved ? safeParseArray(saved) : ["王工", "李工", "陈工"];
  const used = items.map((item) => item.owner).filter(Boolean);
  return [...new Set([...base, ...used])];
}

function safeParseArray(value) {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveProjects() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

function saveOwners() {
  localStorage.setItem(OWNER_STORAGE_KEY, JSON.stringify(owners));
}

function fillSelect(select, values, includeBlank = false, blankLabel = "") {
  select.innerHTML = "";
  if (includeBlank) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = blankLabel;
    select.append(option);
  }
  values.forEach((value) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.append(option);
  });
}

function renderHead() {
  tableHead.innerHTML = "";
  columns.forEach((column) => {
    const th = document.createElement("th");
    th.textContent = column.label;
    tableHead.append(th);
  });
}

function renderFilters() {
  const titles = [...new Set(projects.map((project) => project.title).filter(Boolean))];
  fillSelect(titleFilter, titles, true, "全部标题");
  fillSelect(typeFilter, projectTypes, true, "全部类型");
  fillSelect(statusFilter, statuses, true, "全部状态");
  titleFilter.value = filters.title;
  typeFilter.value = filters.type;
  statusFilter.value = filters.status;
}

function visibleProjects() {
  const search = filters.search.trim().toLowerCase();
  return projects
    .filter((project) => {
      const matchesSearch =
        !search ||
        Object.entries(project)
          .filter(([key]) => key !== "rendering")
          .some(([, value]) => String(value).toLowerCase().includes(search));
      const matchesTitle = !filters.title || project.title === filters.title;
      const matchesType = !filters.type || project.projectType === filters.type;
      const matchesStatus = !filters.status || project.status === filters.status;
      return matchesSearch && matchesTitle && matchesType && matchesStatus;
    })
    .sort((a, b) => {
      const titleCompare = a.title.localeCompare(b.title, "zh-CN");
      if (titleCompare !== 0) return titleCompare;
      return a.subItem.localeCompare(b.subItem, "zh-CN");
    });
}

function renderBody() {
  projectBody.innerHTML = "";
  visibleProjects().forEach((project, index, list) => {
    const row = document.createElement("tr");
    if (index === 0 || project.title !== list[index - 1].title) row.classList.add("group-start");
    columns.forEach((column) => {
      const td = document.createElement("td");
      td.append(createCell(project, column));
      row.append(td);
    });
    projectBody.append(row);
  });
  renderFilters();
  updateSummary();
}

function createCell(project, column) {
  if (column.type === "action") {
    const wrap = document.createElement("div");
    wrap.className = "action-cell";
    const childButton = document.createElement("button");
    childButton.type = "button";
    childButton.title = "在同一标题下新增子项";
    childButton.textContent = "＋";
    childButton.addEventListener("click", () => addProject(project.title));

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-btn";
    deleteButton.type = "button";
    deleteButton.title = "删除子项";
    deleteButton.textContent = "×";
    deleteButton.addEventListener("click", () => deleteProject(project.id));
    wrap.append(childButton, deleteButton);
    return wrap;
  }

  if (column.type === "image") return createImageCell(project);
  if (column.type === "owner") return createOwnerCell(project);

  if (column.type === "status") {
    const wrap = document.createElement("div");
    wrap.className = "status-cell";
    const select = document.createElement("select");
    const badge = document.createElement("span");
    select.className = "cell-select";
    fillSelect(select, column.options);
    select.value = project[column.key] || column.options[0];
    setBadge(badge, select.value);
    select.addEventListener("change", () => {
      project[column.key] = select.value;
      saveProjects();
      renderBody();
    });
    wrap.append(select, badge);
    return wrap;
  }

  if (column.type === "select") {
    const select = document.createElement("select");
    select.className = "cell-select";
    fillSelect(select, column.options);
    select.value = project[column.key] || column.options[0];
    select.addEventListener("change", () => updateProject(project.id, column.key, select.value));
    return select;
  }

  if (column.type === "textarea") {
    const textarea = document.createElement("textarea");
    textarea.className = ["cell-textarea", column.className].filter(Boolean).join(" ");
    textarea.value = project[column.key] ?? "";
    textarea.addEventListener("input", () => updateProject(project.id, column.key, textarea.value, false));
    textarea.addEventListener("blur", saveProjects);
    return textarea;
  }

  const input = document.createElement("input");
  input.className = ["cell-input", column.className].filter(Boolean).join(" ");
  input.type = column.type;
  if (column.type === "date") input.className = "cell-date";
  input.value = project[column.key] ?? "";
  input.addEventListener("input", () => updateProject(project.id, column.key, input.value, false));
  input.addEventListener("blur", () => {
    saveProjects();
    renderFilters();
  });
  return input;
}

function createImageCell(project) {
  const wrap = document.createElement("div");
  wrap.className = "image-cell";

  const preview = document.createElement("button");
  preview.type = "button";
  preview.className = "image-preview";
  preview.title = project.rendering ? "点击查看效果图" : "上传效果图";

  if (project.rendering) {
    const img = document.createElement("img");
    img.src = project.rendering;
    img.alt = "效果图";
    preview.append(img);
    preview.addEventListener("click", () => openImage(project.rendering));
  } else {
    preview.textContent = "上传";
  }

  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.addEventListener("change", (event) => {
    const [file] = event.target.files;
    if (!file) return;
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      project.rendering = reader.result;
      saveProjects();
      renderBody();
    });
    reader.readAsDataURL(file);
  });

  const upload = document.createElement("label");
  upload.className = "mini-file";
  upload.textContent = project.rendering ? "更换" : "选择";
  upload.append(input);

  wrap.append(preview, upload);
  if (project.rendering) {
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "mini-btn";
    clear.textContent = "清除";
    clear.addEventListener("click", () => {
      project.rendering = "";
      saveProjects();
      renderBody();
    });
    wrap.append(clear);
  }
  return wrap;
}

function createOwnerCell(project) {
  const wrap = document.createElement("div");
  wrap.className = "owner-cell";
  const select = document.createElement("select");
  select.className = "cell-select";
  fillSelect(select, owners, true, "未指定");
  select.value = project.owner || "";
  select.addEventListener("change", () => updateProject(project.id, "owner", select.value));

  const add = document.createElement("button");
  add.type = "button";
  add.className = "mini-btn";
  add.title = "新增负责人";
  add.textContent = "＋";
  add.addEventListener("click", () => {
    const name = prompt("请输入负责人姓名");
    if (!name || !name.trim()) return;
    const cleanName = name.trim();
    if (!owners.includes(cleanName)) owners.push(cleanName);
    project.owner = cleanName;
    saveOwners();
    saveProjects();
    renderBody();
  });

  wrap.append(select, add);
  return wrap;
}

function openImage(src) {
  const imageWindow = window.open("");
  if (!imageWindow) return;
  const img = imageWindow.document.createElement("img");
  img.src = src;
  img.alt = "效果图";
  img.style.cssText = "max-width:100%;height:auto;display:block;margin:auto;";
  imageWindow.document.body.style.margin = "0";
  imageWindow.document.body.append(img);
}

function setBadge(badge, status) {
  const classMap = {
    未开始: "idle",
    进行中: "active",
    待确认: "pending",
    风险: "risk",
    已完成: "done",
  };
  badge.className = `badge ${classMap[status] || "active"}`;
  badge.textContent = status;
}

function updateProject(id, key, value, shouldSave = true) {
  const project = projects.find((item) => item.id === id);
  if (!project) return;
  project[key] = value;
  if (shouldSave) {
    saveProjects();
    updateSummary();
  }
}

function deleteProject(id) {
  projects = projects.filter((project) => project.id !== id);
  saveProjects();
  renderBody();
}

function addProject(title = "") {
  projects.unshift({
    id: crypto.randomUUID(),
    title: title || "新标题",
    subItem: "新子项",
    projectType: projectTypes[0],
    rendering: "",
    owner: owners[0] || "",
    productManager: "",
    startDate: new Date().toISOString().slice(0, 10),
    dueDate: "",
    status: "未开始",
    remark: "",
  });
  saveProjects();
  renderBody();
}

function updateSummary() {
  const list = visibleProjects();
  const today = new Date(new Date().toDateString());
  const titleCount = new Set(list.map((item) => item.title).filter(Boolean)).size;
  const activeCount = list.filter((item) => item.status === "进行中").length;
  const riskCount = list.filter((item) => {
    const isOverdue =
      item.dueDate && new Date(`${item.dueDate}T00:00:00`) < today && item.status !== "已完成";
    return item.status === "风险" || isOverdue;
  }).length;

  document.querySelector("#totalProjects").textContent = list.length;
  document.querySelector("#riskProjects").textContent = titleCount;
  document.querySelector("#pilotProjects").textContent = activeCount;
  document.querySelector("#avgProgress").textContent = riskCount;
}

function exportCsv() {
  const exportColumns = columns.filter((column) => column.type !== "action" && column.type !== "image");
  const keys = exportColumns.map((column) => column.key);
  const labels = exportColumns.map((column) => column.label);
  const rows = [labels, ...projects.map((project) => keys.map((key) => project[key] ?? ""))];
  const csv = rows
    .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
    .join("\n");
  downloadFile(`硬件研发项目表-${todayString()}.csv`, `\uFEFF${csv}`, "text/csv;charset=utf-8");
}

function exportJson() {
  downloadFile(
    `硬件研发项目表-${todayString()}.json`,
    JSON.stringify(projects, null, 2),
    "application/json",
  );
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function todayString() {
  return new Date().toISOString().slice(0, 10);
}

function parseDelimited(text) {
  const cleanText = text.replace(/^\uFEFF/, "").trim();
  if (!cleanText) return [];

  const delimiter = cleanText.includes("\t") ? "\t" : ",";
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < cleanText.length; index += 1) {
    const char = cleanText[index];
    const next = cleanText[index + 1];

    if (char === '"') {
      if (quoted && next === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
      continue;
    }

    if (char === delimiter && !quoted) {
      row.push(cell.trim());
      cell = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
      continue;
    }

    cell += char;
  }

  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function aliasKey(label) {
  const cleanLabel = String(label || "").trim().toLowerCase();
  return Object.entries(headerAliases).find(([, aliases]) =>
    aliases.some((alias) => alias.toLowerCase() === cleanLabel),
  )?.[0];
}

function rowsToProjects(rows) {
  if (!rows.length) return [];

  const firstRowKeys = rows[0].map(aliasKey);
  const hasHeader = firstRowKeys.filter(Boolean).length >= 2;
  const fallbackKeys = columns
    .filter((column) => !["action", "image"].includes(column.type))
    .map((column) => column.key);
  const keys = hasHeader ? firstRowKeys : fallbackKeys;
  const dataRows = hasHeader ? rows.slice(1) : rows;

  return dataRows
    .filter((row) => row.some(Boolean))
    .map((row) => {
      const item = {};
      row.forEach((value, index) => {
        const key = keys[index];
        if (!key) return;
        item[key] = key.includes("Date") ? normalizeDateValue(value) : value;
      });
      return normalizeProject(item);
    })
    .filter((project) => project.title || project.subItem || project.owner || project.remark);
}

function normalizeDateValue(value) {
  const cleanValue = String(value || "").trim();
  if (!cleanValue) return "";
  const match = cleanValue.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})/);
  if (!match) return cleanValue;
  const [, year, month, day] = match;
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

function projectSignature(project) {
  return [project.title, project.subItem, project.owner, project.dueDate].join("|").toLowerCase();
}

function importTableText(text, mode = "append") {
  const importedProjects = rowsToProjects(parseDelimited(text));
  let changedCount = importedProjects.length;
  if (!importedProjects.length) {
    alert("没有识别到可导入的表格内容。");
    return false;
  }

  if (mode === "replace") {
    projects = importedProjects;
  } else {
    const existing = new Set(projects.map(projectSignature));
    const newRows = importedProjects.filter((project) => !existing.has(projectSignature(project)));
    changedCount = newRows.length;
    projects = [...projects, ...newRows];
  }

  owners = loadOwners(projects);
  saveOwners();
  saveProjects();
  renderBody();
  alert(`已导入 ${changedCount} 条，当前表共 ${projects.length} 条。`);
  return true;
}

function importJson(file) {
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    try {
      const imported = JSON.parse(reader.result);
      if (!Array.isArray(imported)) throw new Error("JSON root must be an array");
      projects = imported.map(normalizeProject);
      owners = loadOwners(projects);
      saveOwners();
      saveProjects();
      renderBody();
    } catch {
      alert("导入失败，请确认文件是由本表格导出的 JSON。");
    }
  });
  reader.readAsText(file);
}

function importTableFile(file) {
  const reader = new FileReader();
  reader.addEventListener("load", () => importTableText(reader.result, "append"));
  reader.readAsText(file);
}

function bindEvents() {
  document.querySelector("#addRowBtn").addEventListener("click", () => addProject());
  document.querySelector("#pasteTableBtn").addEventListener("click", () => {
    pasteTableInput.value = "";
    pasteModeSelect.value = "append";
    pasteDialog.showModal();
  });
  document.querySelector("#confirmPasteBtn").addEventListener("click", () => {
    if (importTableText(pasteTableInput.value, pasteModeSelect.value)) pasteDialog.close();
  });
  document.querySelector("#exportCsvBtn").addEventListener("click", exportCsv);
  document.querySelector("#exportJsonBtn").addEventListener("click", exportJson);
  document.querySelector("#resetBtn").addEventListener("click", () => {
    projects = defaultProjects();
    owners = loadOwners(projects);
    saveOwners();
    saveProjects();
    filters = { search: "", title: "", type: "", status: "" };
    searchInput.value = "";
    renderBody();
  });
  document.querySelector("#importJsonInput").addEventListener("change", (event) => {
    const [file] = event.target.files;
    if (file) importJson(file);
    event.target.value = "";
  });
  document.querySelector("#importTableInput").addEventListener("change", (event) => {
    const [file] = event.target.files;
    if (file) importTableFile(file);
    event.target.value = "";
  });

  searchInput.addEventListener("input", () => {
    filters.search = searchInput.value;
    renderBody();
  });
  titleFilter.addEventListener("change", () => {
    filters.title = titleFilter.value;
    renderBody();
  });
  typeFilter.addEventListener("change", () => {
    filters.type = typeFilter.value;
    renderBody();
  });
  statusFilter.addEventListener("change", () => {
    filters.status = statusFilter.value;
    renderBody();
  });
}

renderHead();
renderFilters();
bindEvents();
renderBody();
